import type { DomainOffer } from "../types";
import { porkbunCheck } from "../purchase/porkbun";
import { checkDomains } from "./availability";
import { fetchPorkbunPrices, findRenewalTrap, quotesFor } from "./pricing";

/** Availability + every registrar's quote for each domain, ranked by 5-year cost. */
export async function buildOffers(domains: string[]): Promise<{ offers: DomainOffer[]; livePricing: boolean }> {
  const [checks, live] = await Promise.all([checkDomains(domains), fetchPorkbunPrices()]);
  const offers = await Promise.all(
    checks.map(async (check): Promise<DomainOffer> => {
      // With Porkbun keys, confirm availability + premium pricing at the registrar.
      let premiumPrice: number | undefined;
      if (check.availability !== "taken") {
        const pb = await porkbunCheck(check.domain);
        if (pb) {
          check.availability = pb.available ? "available" : "taken";
          check.source = "registrar";
          check.confidence = 1;
          check.premium = pb.premium;
          if (pb.premium) premiumPrice = check.premiumPrice = pb.price;
        }
      }
      const quotes = check.availability === "taken" ? [] : quotesFor(check.domain, live, premiumPrice);
      const cheapestFirstYear = [...quotes].sort((a, b) => a.register - b.register)[0];
      return {
        ...check,
        quotes,
        best: quotes[0],
        cheapestFirstYear,
        renewalTrap: findRenewalTrap(quotes),
      };
    }),
  );
  return { offers, livePricing: Boolean(live) };
}

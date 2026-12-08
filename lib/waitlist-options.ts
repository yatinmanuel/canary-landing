/* The waitlist's optional questions, shared by the form and the API that
   checks answers against them. Values are stored as-is on the Resend contact,
   so keep them readable, and don't rename one without updating old contacts. */

export const VEHICLES = ["Exotic and supercars", "Luxury", "Sports and performance", "Everyday cars", "SUVs and trucks", "Vans and commercial", "Electric"]
export const USES = ["Rented out on a sharing platform", "Rental business", "Company or employee fleet", "Personal or family"]
export const INTERESTS = ["How cars are driven", "Location and theft", "Health and maintenance", "Blocking the engine remotely", "Trip records", "Alerts on my phone"]

/* Every question also offers "Other" with a short typed answer, saved as
   "Other: <their words>" alongside the picked options. */
export const OTHER = "Other"
export const OTHER_MAX = 80

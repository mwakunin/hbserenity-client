import { notFound } from "next/navigation";

import { BookingPanel } from "@/components/booking-panel";
import { HostContacts } from "@/components/host-contacts";
import { PropertyGallery } from "@/components/property-gallery";
import { ApiError, apiGet } from "@/lib/api/client";
import { formatMoney, pluralise } from "@/lib/format";
import { requireHost } from "@/lib/site";

type Property = Awaited<ReturnType<typeof loadProperty>>;

async function loadProperty(id: string) {
  return apiGet<"/properties/{id}">(`/properties/${id}`);
}

export async function generateMetadata({ params }: PageProps<"/properties/[id]">) {
  const { id } = await params;
  try {
    const property = await loadProperty(id);
    return { title: property.title, description: property.description };
  }
  catch {
    // A missing listing gets the default title; the page itself 404s below.
    return {};
  }
}

export default async function PropertyPage({ params }: PageProps<"/properties/[id]">) {
  const { id } = await params;
  const host = await requireHost();

  let property: Property;
  try {
    property = await loadProperty(id);
  }
  catch (error) {
    // The API answers 404 for a draft listing as well as a missing one, so an
    // unpublished property is genuinely not discoverable by guessing an id.
    if (error instanceof ApiError && error.status === 404)
      notFound();
    throw error;
  }

  /*
   * A failed request and a listing with no reviews are different answers.
   * Collapsing both to null told every guest "no reviews yet" whenever the
   * API was briefly unreachable, which quietly understates a listing that has
   * good ones — and gives nobody a reason to try again.
   */
  const reviews = await apiGet<"/properties/{id}/reviews">(
    `/properties/${id}/reviews?limit=3`,
  ).then(data => ({ ok: true as const, data })).catch(() => ({ ok: false as const }));

  return (
    <article className={host.takesBookings ? "pb-28" : "pb-10"}>
      <PropertyGallery images={property.images} title={property.title} />

      <div className="px-4">
        <header className="pt-5">
          <p className="text-xs uppercase tracking-wide text-on-surface-variant">
            {property.town}
            ,
            {" "}
            {property.county}
          </p>
          <h1 className="mt-1 font-headline text-2xl leading-tight text-on-surface">
            {property.title}
          </h1>

          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-on-surface-variant">
            <li>{pluralise(property.maxGuests, "guest")}</li>
            <li aria-hidden>·</li>
            <li>
              {property.bedrooms === 0
                ? "Studio"
                : pluralise(property.bedrooms, "bedroom")}
            </li>
            <li aria-hidden>·</li>
            <li>{pluralise(property.beds, "bed")}</li>
            <li aria-hidden>·</li>
            <li>
              {property.bathrooms === 0
                ? "Shared bathroom"
                : pluralise(property.bathrooms, "bathroom")}
            </li>
          </ul>
        </header>

        <section className="mt-6">
          <h2 className="font-headline text-lg text-on-surface">About this escape</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-on-surface-variant">
            {property.description}
          </p>
        </section>

        {property.amenities.length > 0 && (
          <section className="mt-6">
            <h2 className="font-headline text-lg text-on-surface">Amenities</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {property.amenities.map(a => (
                <li
                  key={a.id}
                  className="rounded-md bg-surface-container px-3 py-2 text-xs text-on-surface"
                >
                  {a.name}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h2 className="font-headline text-lg text-on-surface">Reviews</h2>
            {reviews.ok && reviews.data.summary.count > 0 && (
              <p className="text-xs text-on-surface-variant">
                ★
                {" "}
                {reviews.data.summary.averageRating?.toFixed(1)}
                {" · "}
                {pluralise(reviews.data.summary.count, "review")}
              </p>
            )}
          </div>

          {!reviews.ok
            ? (
                <p className="mt-2 text-sm text-on-surface-variant">
                  Reviews could not be loaded just now. Refresh to try again.
                </p>
              )
            : reviews.data.summary.count === 0
              ? (
                  <p className="mt-2 text-sm text-on-surface-variant">
                    No reviews yet — only guests who have completed a stay here can
                    leave one.
                  </p>
                )
              : (
                <ul className="mt-3 space-y-3">
                  {reviews.data.data.map(review => (
                    <li
                      key={review.id}
                      className="rounded-lg bg-surface-container-lowest p-4 ring-1 ring-outline-variant/50"
                    >
                      <p className="text-xs font-medium text-on-surface">
                        {review.guestName}
                      </p>
                      <p className="mt-1 text-xs text-on-surface-variant">
                        ★
                        {" "}
                        {review.rating}
                        /5
                      </p>
                      {review.comment && (
                        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                          {review.comment}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
        </section>
      </div>

      {/*
        A booking holds its nights until it is paid for, and M-Pesa is the only
        way to pay. So a host who cannot be paid yet is contacted instead, and
        so is one whose plan has run out. The API refuses the booking too.
      */}
      {host.takesBookings
        ? (
            <BookingPanel
              propertyId={property.id}
              maxGuests={property.maxGuests}
              pricePerNightCents={property.pricePerNightCents}
              currency={property.currency}
            />
          )
        : (
            <section className="mx-4 mt-8 space-y-2 rounded-lg bg-surface-container p-5 text-sm text-on-surface-variant">
              <p className="text-lg font-semibold text-on-surface">
                {formatMoney(property.pricePerNightCents, property.currency)}
                <span className="text-sm font-normal text-on-surface-variant"> per night</span>
              </p>
              <p>
                {host.name}
                {" is not taking bookings online at the moment."}
                {(host.phone || host.email) && " Contact them to book."}
              </p>
              <HostContacts host={host} />
            </section>
          )}
    </article>
  );
}

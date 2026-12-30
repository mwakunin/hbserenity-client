import type { Host } from "@/lib/site";

/** How to reach a host, or nothing if they have given no way to. */
export function HostContacts({ host }: { host: Host }) {
  if (!host.phone && !host.email)
    return null;

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {host.phone && (
        <li>
          <a href={`tel:${host.phone.replace(/[^\d+]/g, "")}`} className="text-primary underline">
            {host.phone}
          </a>
        </li>
      )}
      {host.email && (
        <li>
          <a href={`mailto:${host.email}`} className="text-primary underline">
            {host.email}
          </a>
        </li>
      )}
    </ul>
  );
}

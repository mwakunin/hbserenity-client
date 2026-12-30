/**
 * The product's own domain. Hosts live on subdomains of it, as they do for the
 * API, whose `ROOT_DOMAIN` this has to match.
 */
export const ROOT_DOMAIN = (process.env.ROOT_DOMAIN ?? "localhost").trim().toLowerCase();

/** Carries the path of the page being opened, from `proxy.ts` to the page. */
export const PATH_HEADER = "x-visited-path";

const withoutPort = (address: string) => address.trim().toLowerCase().replace(/:\d+$/, "");

/** Whether an address is the product's own and not a host's. */
export function isRootAddress(address: string | null, rootDomain = ROOT_DOMAIN): boolean {
  const name = withoutPort(address ?? "");
  return name === rootDomain || name === `www.${rootDomain}`;
}

/**
 * The address of a host's site.
 *
 * It keeps the port, so that it also works on somebody's own machine.
 *
 * @param address the `Host` header of the request being answered, at any address of ours
 */
export function hostAddress(subdomain: string, address: string, rootDomain = ROOT_DOMAIN): string {
  const port = address.trim().match(/:\d+$/)?.[0] ?? "";
  return `${subdomain}.${rootDomain}${port}`;
}

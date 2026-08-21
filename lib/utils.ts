export function nanoid(size: number = 21): string {
  const alphabet = 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLFGQZ_flavor';
  let id = '';
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  while (size--) {
    id += alphabet[bytes[size] & 63];
  }
  return id;
}

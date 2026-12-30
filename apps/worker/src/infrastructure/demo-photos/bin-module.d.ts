/** What a `.bin` import holds: the bundle carries the file as bytes, whatever its real format. */
declare module '*.bin' {
  const bytes: ArrayBuffer
  export default bytes
}

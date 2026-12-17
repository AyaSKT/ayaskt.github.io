declare module 'subset-font' {
  export default function subset(data: Buffer, text: string, options: { targetFormat: 'woff2' }): Promise<Buffer>;
}

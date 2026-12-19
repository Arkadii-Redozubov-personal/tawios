import Image, { type ImageProps } from 'next/image';

export function ProductImage(props: ImageProps) {
  // These bundled WebP files are already resized and compressed. Serve them
  // directly so small accessory photos do not wait for AVIF generation.
  const bundledAccessory = typeof props.src === 'string' && /^\/images\/accessories\/[A-Za-z0-9_-]+\.webp$/.test(props.src);
  return <Image {...props} alt={props.alt} unoptimized={props.unoptimized || bundledAccessory} />;
}

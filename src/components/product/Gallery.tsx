"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./Gallery.module.css";

type Props = {
  images: { src: string; alt: string }[];
  rarity: "common" | "rare" | "epic";
};

export function Gallery({ images, rarity }: Props) {
  const [current, setCurrent] = useState(0);
  const image = images[current];
  if (!image) return null;

  return (
    <div className={styles.galeria} data-rarity={rarity}>
      <div className={styles.principal}>
        <Image src={image.src} alt={image.alt} width={400} height={500} unoptimized priority />
      </div>
      {images.length > 1 && (
        <ul role="list" className={styles.miniaturas} aria-label="Elegir imagen">
          {images.map((img, i) => (
            <li key={img.src}>
              <button type="button" aria-pressed={i === current} onClick={() => setCurrent(i)}>
                <Image src={img.src} alt="" width={80} height={100} unoptimized />
                <span className="visualmente-oculto">{img.alt}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

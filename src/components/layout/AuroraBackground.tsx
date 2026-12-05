import React from "react";

/**
 * FikirHane zemini — statik, tamamen koddan üretilir.
 *
 * Katmanlar (alttan üste):
 *   1. Taban            --aurora-base (kobalt tonlu nötr)
 *   2. Kobalt aydınlığı sol üst köşede, çok düşük doygunlukta
 *   3. Sıcak yansıma    sağ altta, kıvılcım rengine göz kırpar
 *
 * Hareket, ızgara, gren ve imleç hüzmesi yok: zemin içeriğin arkasında
 * sessiz kalır, kişiliği başlıklar ve tek amber eylem taşır.
 * Renkler tokens.css'ten gelir; light/dark geçişinde kendiliğinden değişir.
 */
export const AuroraBackground: React.FC = () => (
  <div className="aurora" aria-hidden="true">
    <div className="aurora-wash aurora-wash--1" />
    <div className="aurora-wash aurora-wash--2" />
    <div className="aurora-wash aurora-wash--3" />
  </div>
);

import React from "react";

/**
 * FikirHane zemini — koddan üretilir, görsel dosyası yok.
 *
 * Dört yumuşak ışık lekesi (kobalt, camgöbeği, kıvılcım, gök) yavaşça süzülür;
 * yalnızca transform animasyonu, bulanıklık sabit. İlk sürümdeki canlılığın
 * sakinleşmiş hali: düşük doygunluk, 40–70 sn'lik döngüler. İmleç hüzmesi, ızgara
 * ve gren yok. Renkler tokens.css'ten gelir; azaltılmış harekette lekeler durur.
 */
export const AuroraBackground: React.FC = () => (
  <div className="aurora" aria-hidden="true">
    <div className="aurora-blob aurora-blob--4" />
    <div className="aurora-blob aurora-blob--1" />
    <div className="aurora-blob aurora-blob--2" />
    <div className="aurora-blob aurora-blob--3" />
  </div>
);

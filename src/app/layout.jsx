import "../index.css";
import Script from "next/script";

const GOOGLE_ANALYTICS_ID = "G-H5HBBZGQ91";

export const metadata = {
  title: "deepHPI · Host–Pathogen Protein–Protein Interaction Platform",
  description:
    "Convolutional neural network prediction and bipartite network visualization of host–pathogen protein–protein interactions across Plant–Pathogen, Human–Bacteria, Human–Virus, and Animal–Pathogen systems (Briefings in Bioinformatics, 2022).",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ANALYTICS_ID}`}
        strategy="afterInteractive"
      />
      <Script id="deephpi-google-tag" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GOOGLE_ANALYTICS_ID}');`}
      </Script>
    </html>
  );
}

import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

const BASE_URL = "https://pool-play-slots.lovable.app";

interface PageSEOProps {
  title: string;
  description: string;
  noindex?: boolean;
  path?: string; // override canonical path; defaults to current location.pathname
}

export default function PageSEO({ title, description, noindex, path }: PageSEOProps) {
  const location = useLocation();
  const canonicalPath = path ?? location.pathname;
  const canonicalUrl = `${BASE_URL}${canonicalPath}`;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
}

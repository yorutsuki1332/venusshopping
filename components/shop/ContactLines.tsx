export function ContactLines({ whatsappNumber, contactEmail }: { whatsappNumber: string; contactEmail: string }) {
  const digits = whatsappNumber.replace(/\D/g, "");
  const email = contactEmail.trim();
  return (
    <ul className="space-y-1 text-sm leading-relaxed">
      <li>網站：venusshopping.vercel.app</li>
      <li>Facebook：女神又shopping</li>
      <li>Instagram：@venusshopshopping</li>
      {digits ? (
        <li>
          WhatsApp：
          <a href={`https://wa.me/${digits}`} className="underline">
            {digits}
          </a>
        </li>
      ) : null}
      {email ? (
        <li>
          電郵：
          <a href={`mailto:${email}`} className="underline">
            {email}
          </a>
        </li>
      ) : null}
    </ul>
  );
}

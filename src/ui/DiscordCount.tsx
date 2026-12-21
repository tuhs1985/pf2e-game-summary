const limit = 2000;
const number = new Intl.NumberFormat("en-US");

export function DiscordCount({ text }: { text: string }) {
  const over = text.length - limit;
  return (
    <small className={over > 0 ? "bad" : undefined} aria-label="Discord character count">
      {number.format(text.length)} / {number.format(limit)} characters
      {over > 0 && (
        <span role="alert">
          {" · "}
          {number.format(over)} over the standard Discord limit. Shorten or split before posting.
        </span>
      )}
    </small>
  );
}

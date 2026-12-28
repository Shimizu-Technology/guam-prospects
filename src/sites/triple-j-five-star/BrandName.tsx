/** At headline sizes the ® needs setting small, the way a sign painter would. */
export function BrandName({ name }: { name: string }) {
  const [before, after] = name.split("®");
  if (after === undefined) return <>{name}</>;
  return (
    <>
      {before}
      <span className="fs-r">®</span>
      {after}
    </>
  );
}

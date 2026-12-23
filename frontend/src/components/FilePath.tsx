/** The folder stays quiet and the file name carries the weight. */
export default function FilePath({ path }: { path: string }) {
  const cut = path.lastIndexOf("/") + 1;
  return (
    <span className="file-path">
      {cut > 0 && <span>{path.slice(0, cut)}</span>}
      <strong>{path.slice(cut)}</strong>
    </span>
  );
}

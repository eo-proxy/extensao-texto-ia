// Diferenças por palavras. Limita o trabalho em mensagens longas ou muito diferentes.
export function changes(original, revised) {
  const split = text => text.match(/\s+|[\p{L}\p{M}\p{N}]+|[^\s\p{L}\p{M}\p{N}]+/gu) || [];
  const a = split(original), b = split(revised);
  const width = b.length + 1;
  if ((a.length + 1) * width > 350000) return [{ original, revised }];
  const lengths = new Uint16Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const n = i * width + j;
      lengths[n] = a[i] === b[j] ? 1 + lengths[n + width + 1] : Math.max(lengths[n + width], lengths[n + 1]);
    }
  }
  const parts = [];
  function add(before, after, same) {
    if (parts.at(-1)?.same !== same) parts.push({ original: "", revised: "", same });
    const part = parts.at(-1);
    part.original += before;
    part.revised += after;
  }
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    const n = i * width + j;
    if (a[i] === b[j]) add(a[i++], b[j++], true);
    else if (j === b.length || (i < a.length && lengths[n + width] >= lengths[n + 1])) add(a[i++], "", false);
    else add("", b[j++], false);
  }
  for (let k = parts.length - 2; k > 0; k--) {
    if (parts[k].same && !parts[k].original.trim()) {
      const [left, space, right] = parts.splice(k - 1, 3);
      addMerged(left, space, right, k - 1);
      k--;
    }
  }
  function addMerged(left, space, right, index) {
    parts.splice(index, 0, { original: left.original + space.original + right.original,
      revised: left.revised + space.revised + right.revised, same: false });
  }
  return parts.length > 160 ? [{ original, revised }] : parts;
}

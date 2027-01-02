/** The same things, saying how many have gone by. */
export async function* counted<T>(
  things: AsyncIterable<T>,
  onCount: (count: number) => void,
): AsyncGenerator<T> {
  let count = 0;
  for await (const thing of things) {
    count += 1;
    onCount(count);
    yield thing;
  }
}

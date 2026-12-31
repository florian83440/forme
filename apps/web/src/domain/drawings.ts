// Dessins : Everkinetic, Workout Guide, CC BY-SA 4.0. Voir dessins/exercices/.
const files = import.meta.glob<string>('../../../../dessins/exercices/*.svg', {
  query: '?url',
  import: 'default',
  eager: true,
})

const urls = new Map(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1), url]),
)

export const drawingUrl = (fileName: string) => urls.get(fileName) ?? ''

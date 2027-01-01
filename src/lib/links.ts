export const repo = 'https://github.com/eventang2015/ai-explorer'
export const tag = 'labs-v0.3.0'
export const release = repo + '/releases/tag/' + tag
export const archive = repo + '/archive/refs/tags/' + tag + '.zip'
export const lessonArchive = (id: string) =>
  repo + '/releases/download/' + tag + '/ai-explorer-' + id + '.zip'
export function guide(id: string) {
  const group =
    ['4', '5', '8'].includes(id[0]) || ['9.41', '9.42'].includes(id) ? '0' + id[0] : 'shared'
  return repo + '/blob/' + tag + '/labs/' + group + '/README.md'
}

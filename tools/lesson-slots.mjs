// Keep the printed lesson readable before the reader module arrives.
export default function lessonSlots() {
  return {
    name: 'lesson-slots',
    enforce: 'pre',
    transform(source, id) {
      if (!/\/content\/lessons\/[1-9]\.\d\d\.mdx$/.test(id)) return
      return source
        .replace(
          /^\[\[(LAB|QUIZ)(?::(\w+))?\]\]$/gm,
          (_, type, part) =>
            '<p data-slot="' +
            (part || type) +
            '">' +
            (type === 'LAB' ? '实验' : '测验') +
            '加载中，请启用 JavaScript 进行互动。</p>',
        )
        .replace(
          /^\*\*答案\*\*([^\r\n]+)$/gm,
          '\n<details data-answer="true">\n<summary>展开参考解答</summary>\n\n**答案**$1\n\n</details>',
        )
    },
  }
}

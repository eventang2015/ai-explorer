// Question shortcuts are curated offline. Keep unmatched terms for exact/substring lookup.
export function searchIntent(input: string) {
  let q = input
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[?？。!！]+$/, '')
    .trim()
  const compact = q.replace(/\s/g, '').replace(/^请问/, '')
  const shortcuts = [
    [
      /^(?:我想|我想学|学)?(?:ai)?(?:零基础|0基础|小白|新手|初学者|入门)(?:ai)?(?:怎么学|怎么学ai|如何学ai|从哪里开始|怎么入门|从哪开始|入门|教程)?$/,
      '通识入门',
    ],
    [
      /^(?:怎么|如何)(?:开始)?(?:学习|学|入门|使用|用)ai$|^ai(?:怎么|如何)(?:学|入门|用)$|^第一次学ai$/,
      '通识入门',
    ],
    [
      /^(?:我想|我)?(?:不想|不|不用|不会|无需|免|不需要)(?:写代码|编程|安装|代码|装软件)(?:学ai|能学ai吗)?$/,
      '网页路线',
    ],
    [
      /^(?:怎么|如何)?(?:用)?(?:node(?:\.js)?)?(?:做|开发|搭建|学)?(?:自己的)?(?:ai应用|ai助手|智能客服)(?:开发|开发入门|怎么做)?$/,
      '开发路线',
    ],
    [/^(?:ai)?(?:为什么|怎么)?(?:总是|会)?(?:胡说八道|乱说|说错|编造|瞎编|胡说)(?:答案)?$/, '幻觉'],
    [
      /^(?:ai)?(?:为什么|怎么|如何)?(?:会|不|能)?(?:记住|记得|忘记|记不住)(?:我|上次对话|之前的话|我的名字)?$/,
      '记忆',
    ],
    [/^(?:怎么|如何)?(?:让)?ai(?:怎么|如何)?(?:读|查|搜索)(?:文件|资料|文档)$/, 'rag'],
  ] as const
  for (const [pattern, key] of shortcuts) if (pattern.test(compact)) return key
  q = q
    .replace(/^(?:请问|我想知道|我想学)\s*/, '')
    .replace(
      /^(?:什么是|什么叫|怎么入门|如何入门|怎样入门|入门|如何学习|怎么学习|如何使用|怎么用|零基础学)\s*(?=\S)/,
      '',
    )
    .replace(/\s*(?:是什么|怎么入门|如何入门|入门教程|入门|怎么用|有什么用|是什么意思|是啥)$/, '')
    .trim()
  return q || compact
}

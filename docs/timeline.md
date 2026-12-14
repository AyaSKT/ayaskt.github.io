---
layout: TimelinePage
title: 时间线
pageClass: timeline-layout
sidebar: false
aside: false
outline: false
footer: false
comments: false
backToTop: false
docMeta: false
pdf: false
timeline:
  # 页面抬头；主标题直接使用上方的 title。
  kicker: 'AYASKT WORKSPACE · TIMELINE'
  ariaLabel: '学习笔记时间线'

  # 同一月份的日期和节点共用一种颜色。
  dateAccents:
    '2026.12': green
    '2026.11': amber
    '2026.07': cyan
    '2026.06': blue
    '2026.05': purple
    '2026.04': green
    '2026.03': frost
    '2026.01': indigo
    '2025.12': rose
    '2025.06': amber
    '2025.05': teal
    '2025.01': cyan
    '2024.12': blue
    '2024.11': purple

  # key 固定为“课程目录名::YYYY.MM”。条目顺序也决定同月卡片的顺序。
  # cover 是相对于 docs/ 的原图路径；留空即为无封面卡片。
  entries:
    - key: 'ADC::2026.12'
      course: '高阶数字通信 ADC'
      title: 'Lecture 11 - 15'
      description: '呼唤春日的暴风雨 我大哭不止'
      cover: 'Y4S1/ADC/Lecture 14.attachments/spring-storm-cover.jpg'
      imageAlt: '高阶数字通信 ADC 2026年12月笔记封面'
      imagePosition: center
      accent: green

    - key: 'ADC::2026.11'
      course: '高阶数字通信 ADC'
      title: 'Lecture 1 - 9'
      description: '为了我自己，只是如此，就仅仅是如此而已。'
      cover: 'Y4S1/ADC/Lecture 1.attachments/1793780893664.jpg'
      imageAlt: '高阶数字通信 ADC 2026年11月笔记封面'
      imagePosition: center
      accent: amber

    - key: 'CC::2026.11'
      course: '纠错编码 CC'
      title: 'Lecture 1 - 6'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: cyan

    - key: 'IT::2026.07'
      course: '信息论基础 IT'
      title: 'Lecture 2 - 11'
      description: '梦想和希望究竟是什么？ 想做的事情就只有这些吗？'
      cover: 'Y3S1/IT/IT-Lecture-2.attachments/1783151674756.jpg'
      imageAlt: '信息论基础 IT 2026年07月笔记封面'
      imagePosition: center
      accent: cyan

    - key: 'EPMF::2026.06'
      course: '工程项目管理与财务 EPM&F'
      title: 'Lecture 2 - 16'
      description: '可是啊我仍感到迷茫，老师可否为我指引人生方向？'
      cover: 'Y3S2/EPMF/Block 1/Lecture 2.attachments/1774261367954.PNG'
      imageAlt: '工程项目管理与财务 EPM&F 2026年06月笔记封面'
      imagePosition: center
      accent: blue

    - key: 'DSP::2026.06'
      course: '数字信号处理 DSP'
      title: 'Chapter 7 - 11'
      description: '愿你的青春如花般绽放。'
      cover: 'Y3S2/DSP/DSP Chapter 7.attachments/1773645635605.JPG'
      imageAlt: '数字信号处理 DSP 2026年06月笔记封面'
      imagePosition: center
      accent: purple

    - key: 'EMFT::2026.06'
      course: '电磁场与波 EMFT'
      title: 'Chapter 7 - 8'
      description: '春天与秋天 究竟去了哪里呢？'
      cover: 'Y3S2/EMFT/EMFT Chapter 7.attachments/1778750317994.PNG'
      imageAlt: '电磁场与波 EMFT 2026年06月笔记封面'
      imagePosition: center
      accent: green

    - key: 'CPS_N::2026.06'
      course: '通信原理与系统 CPS_N'
      title: 'Lecture 1 - 19'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: frost

    - key: 'CCD::2026.06'
      course: '通信电路设计 CCD'
      title: 'Lecture 2 - 20'
      description: '今天我们一起出去走一走吧，抬起头来缓缓迈步。'
      cover: 'Y3S2/CCD/Part 1/CCD Lecture 2b Semiconductors Basics.attachments/1779784870101.JPG'
      imageAlt: '通信电路设计 CCD 2026年06月笔记封面'
      imagePosition: center
      accent: indigo

    - key: 'EPMF::2026.05'
      course: '工程项目管理与财务 EPM&F'
      title: 'Block 1 - 3'
      description: '落花风里，春意渐行渐远。'
      cover: 'Y3S2/EPMF/Block 2/Lecture 5.attachments/1779869861405.PNG'
      imageAlt: '工程项目管理与财务 EPM&F 2026年05月笔记封面'
      imagePosition: center
      accent: rose

    - key: 'EMFT::2026.05'
      course: '电磁场与波 EMFT'
      title: 'Chapter 3 - 6'
      description: '去做自己力所能及之事吧'
      cover: 'Y3S2/EMFT/EMFT Chapter 3 P I.attachments/1774778776536.PNG'
      imageAlt: '电磁场与波 EMFT 2026年05月笔记封面'
      imagePosition: center
      accent: amber

    - key: 'CCD::2026.05'
      course: '通信电路设计 CCD'
      title: 'Lecture 1 - 10'
      description: '当你离去，我该如何自处？'
      cover: 'Y3S2/CCD/Part 1/CCD Lecture 1 Introduction.attachments/1779783811122.PNG'
      imageAlt: '通信电路设计 CCD 2026年05月笔记封面'
      imagePosition: center
      accent: teal

    - key: 'EMFT::2026.04'
      course: '电磁场与波 EMFT'
      title: 'Chapter 3'
      description: '对不起，我欺骗了你。 对不起，未能说出口。'
      cover: 'Y3S2/EMFT/EMFT Chapter 3 P II.attachments/1774776875485.jpg'
      imageAlt: '电磁场与波 EMFT 2026年04月笔记封面'
      imagePosition: center
      accent: cyan

    - key: 'DSP::2026.03'
      course: '数字信号处理 DSP'
      title: 'Chapter 2 - 6'
      description: '时人不识凌云木，直待凌云始道高。'
      cover: 'Y3S2/DSP/DSP Chapter 2.attachments/1773557886618.PNG'
      imageAlt: '数字信号处理 DSP 2026年03月笔记封面'
      imagePosition: center
      accent: blue

    - key: 'EMFT::2026.03'
      course: '电磁场与波 EMFT'
      title: 'Chapter 2'
      description: '同是天涯沦落人，相逢何必曾相识。'
      cover: 'Y3S2/EMFT/EMFT Chapter 2.attachments/1773559063473.PNG'
      imageAlt: '电磁场与波 EMFT 2026年03月笔记封面'
      imagePosition: center
      accent: purple

    - key: 'AIML::2026.01'
      course: '人工智能与机器学习 AIML'
      title: 'Lecture 1 - 5'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: green

    - key: 'AIML::2025.12'
      course: '人工智能与机器学习 AIML'
      title: 'Lecture 2 - 6'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: frost

    - key: 'EP::2025.06'
      course: '嵌入式处理器 EP'
      title: 'Lecture 1 - 7'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: indigo

    - key: 'EP::2025.05'
      course: '嵌入式处理器 EP'
      title: 'Lecture 8 - 12'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: rose

    - key: 'CAD::2025.01'
      course: '电路分析与设计 CAD'
      title: 'Lecture 2 - 18'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: amber

    - key: 'CAD::2024.12'
      course: '电路分析与设计 CAD'
      title: 'Lecture 7 - 8'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: teal

    - key: 'CAD::2024.11'
      course: '电路分析与设计 CAD'
      title: 'Lecture 9'
      description: ''
      cover: ''
      imageAlt: ''
      imagePosition: center
      accent: cyan
---

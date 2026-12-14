---
aside: false
pageClass: course-index-page
---

# 纠错编码<br>Correction Code<br><span class="h2-in-h1">2208107021</span>

---

<LyricCard
  title="Your Star"
  artist="塞壬唱片-MSR/DJ OKAWARI/Stephanie"
  lang="en"
  album-cover="CC-README.attachments/1782296632353.JPG"
>
  <LyricLine
    original="I drew a picture of you I used to know, "
    translation="我画下脑海中曾经我所熟悉的你，"
  />
  <LyricLine
    original="Still don't recall the color of curtains on the window."
    translation="依旧无法想起 窗户上窗帘的颜色。"
  />

</LyricCard>

---

<CourseIndex
  course="CC"
  basePath="Y4S1/CC"
  hide-cover
  :groups="[
    {
      title: '基础概念',
      items: [
        {
          code: 'Lecture 01',
          title: '编码理论导论',
          subtitle: 'Introduction to Coding Theory',
          link: 'Lecture 1.md'
        },
        {
          code: 'Lecture 02',
          title: '检错、纠错与译码',
          subtitle: 'Detection, Correction and Decoding',
          link: 'Lecture 2.md'
        },
        {
          code: 'Lecture 03',
          title: '有限域',
          subtitle: 'Finite Fields',
          link: 'Lecture 3.md'
        }
      ]
    },
    {
      title: '线性码',
      items: [
        {
          code: 'Lecture 04-1',
          title: '线性码基础',
          subtitle: 'Linear Code Fundamentals',
          link: 'Lecture 4-1.md'
        },
        {
          code: 'Lecture 04-2',
          title: '生成矩阵、校验矩阵与等价码',
          subtitle: 'Generator Matrices, Parity-Check Matrices and Equivalent Codes',
          link: 'Lecture 4-2.md'
        },
        {
          code: 'Lecture 04-3',
          title: '线性码的编码与译码',
          subtitle: 'Encoding and Decoding of Linear Codes',
          link: 'Lecture 4-3.md'
        }
      ]
    },
    {
      title: '参数界与码的构造',
      items: [
        {
          code: 'Lecture 05-1',
          title: '码的界与典型码',
          subtitle: 'Bounds and Classical Codes',
          link: 'Lecture 5-1.md'
        },
        {
          code: 'Lecture 05-2',
          title: '低冗余非线性码',
          subtitle: 'Nonlinear Codes with Low Redundancy',
          link: 'Lecture 5-2.md'
        },
        {
          code: 'Lecture 06',
          title: '码的构造',
          subtitle: 'Constructions of Codes',
          link: 'Lecture 6.md'
        }
      ]
    }
  ]"
/>

**本笔记基于 2026 年秋季纠错编码（Correction Code）课程的 Coding Theory 系列课件整理。**

> [!CAUTION]
> 本笔记基于课程文件整理完成，可能存在知识错误、表述不完整或版本差异。
>
> 如发现错误或有改进建议，欢迎通过评论区或仓库 Issue 反馈。

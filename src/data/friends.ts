import type { ImageMetadata } from 'astro';
import uog from '../assets/friends/uog.png';
import neuroSama from '../assets/friends/neuro-sama.png';
import cateds from '../assets/friends/cateds.jpg';

export type Friend = {
  name: string;
  href: string;
  description?: string;
  action?: string;
  avatar?: ImageMetadata;
  avatarFit?: 'cover' | 'logo';
};

export const friends: Friend[] = [
  {
    name: 'Glasgow College, UESTC',
    href: 'https://www.gla.uestc.edu.cn/',
    description: '毋庸置疑，世界上最伟大的学院。在格院，你只需要学会享受生活。',
    action: 'Click to get CW(s)',
    avatar: uog,
    avatarFit: 'logo',
  },
  {
    name: 'Neuro Sama',
    href: 'https://space.bilibili.com/3546729368520811',
    description: '来看看世界第一的AI主播！"爱，死亡与机器人。"',
    action: 'Bilibili 主页',
    avatar: neuroSama,
  },
  {
    name: 'Study-hub 学汇',
    href: 'https://study-hub.store/',
    description: '一个流淌着知识与蜜的地方。很适合查找各类复习资料。',
    action: '立刻弯道超车',
  },
  {
    name: 'Cateds',
    href: 'https://cateds.github.io/',
    description: '前端的神 & 后端的神 & Rust的神！电子信息专业直接去看🌟✌️笔记就可以考99！',
    action: '点击以膜拜',
    avatar: cateds,
  },
];

import type { QuestionLevel } from '../../domain/questions';

/**
 * Spice (0-3) and trust (1-4) of every partner question, once for all languages
 * (`.specify/guidance.md`, Question game). Entries follow the lines of the category's files;
 * the English text only keeps a row tied to its question (the content test compares it).
 */
type Row = readonly [en: string, spice: number, trust: number];

const rows: Record<string, readonly Row[]> = {
  closeness: [
    ['When do you feel closest to me?', 0, 2],
    ['What is something I do that makes you feel loved?', 0, 2],
    ['What would you like more of in our everyday life?', 0, 1],
    ['How do you like to be touched when you are stressed?', 1, 2],
    ['What is a moment of ours that you replay in your mind?', 0, 2],
    ['When did you last feel truly heard by me?', 0, 3],
    ['What helps you open up when something is bothering you?', 0, 3],
    ['What is something you would like to tell me more often?', 0, 2],
    ['What small gesture would make your day?', 0, 1],
    ['What do you miss from the early days of us?', 1, 3],
    ['How can I support you better when you are tired?', 0, 2],
    ['What is something we do well as a pair?', 0, 1],
    ['What do you need from me when we disagree?', 0, 3],
    ['When do you feel most yourself with me?', 0, 2],
    ['What is something you have never told me and would like to?', 0, 4],
  ],
  'future-together': [
    ['Where do you see us in five years?', 0, 2],
    ['What would our ideal home look like?', 0, 1],
    ['What is one trip we should take together?', 0, 1],
    ['How would you like us to spend our evenings in ten years?', 0, 1],
    ['What tradition would you like us to start?', 0, 1],
    ['What does a good balance of work and rest look like for us?', 0, 1],
    ['What do you hope we will never stop doing?', 0, 2],
    ['What would you like us to save for or build together?', 0, 1],
    ['How do you imagine us growing old together?', 0, 2],
    ['What is one thing we should decide together soon?', 0, 2],
    ['What would you like us to learn together?', 0, 1],
    ['What role do friends and family play in our future?', 0, 2],
    ['How do you want us to handle hard times in the years ahead?', 0, 3],
    ['What is a dream of yours that I could support?', 0, 2],
    ['What would make us proud when we look back?', 0, 2],
  ],
  'us-two': [
    ['What is one small thing I do that you appreciate?', 0, 1],
    ['When in the last month did you feel closest to me?', 0, 2],
    ['What would make our evenings better?', 0, 1],
    ['What is a moment from our early days that you remember warmly?', 1, 2],
    ['What do you need from me when you have a hard day?', 0, 3],
    ['What is something we do well as a pair?', 0, 1],
    ['What is one thing you would like us to try together?', 0, 1],
    ['How do you like to be thanked?', 0, 1],
    ['What helps you feel heard when we talk?', 0, 2],
    ['What is a small ritual of ours that you would like to keep?', 0, 1],
    ['When do you feel most like yourself with me?', 0, 2],
    ['What is something you have wanted to tell me but did not find the moment?', 0, 4],
    ['What did you learn about me this year?', 0, 2],
    ['What would a perfect lazy day together look like?', 0, 1],
    ['What is one thing I could do this week to make your life easier?', 0, 1],
  ],
  intimate: [
    ['What makes you feel desired?', 2, 3],
    ['What kind of touch do you enjoy most right now?', 2, 2],
    ['What would you like us to try more slowly?', 3, 3],
    ['When do you feel most relaxed with me in bed?', 2, 2],
    ['What is something you would like me to ask you more often?', 1, 2],
    ['What mood or setting helps you feel close?', 1, 1],
    ['What is a moment of ours you remember warmly?', 2, 2],
    ['What helps you leave stress behind before we are close?', 2, 2],
    ['How do you like us to talk about what we enjoy?', 2, 3],
    ['What is one thing you would like to change gently?', 3, 3],
    ['How do you like to start, and how do you like me to start?', 3, 3],
    ['What do you need afterwards to feel close?', 2, 3],
    ['What is something new you are curious about, and how could we explore it safely?', 3, 4],
    ['How do you like to say no or not now, and how should I react?', 3, 3],
    ['What would make our time together feel unhurried?', 2, 1],
  ],
};

/** The English text of each row, for the content test. */
export const levelTexts = (category: string): readonly string[] | undefined => rows[category]?.map(([en]) => en);

export const questionLevels = (category: string): QuestionLevel[] | undefined =>
  rows[category]?.map(([, spice, trust]) => ({ spice, trust }));

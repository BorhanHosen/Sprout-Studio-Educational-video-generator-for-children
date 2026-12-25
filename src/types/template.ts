export interface TemplateItem {
  name: string;
  emoji: string;
  article: '' | 'a' | 'an';
  plural?: boolean; // true for naturally-plural names like "Grapes" — renders as "These are Grapes." instead of "This is Grapes."
  color: string;
  extra: string;
}

export interface Template {
  itemLabel: string;
  extraLabel: string;
  extraPh: string;
  items: TemplateItem[];
}

export const TEMPLATES: Record<string, Template> = {
  Fruits: {
    itemLabel: 'Fruit name',
    extraLabel: 'Fun fact',
    extraPh: 'e.g. Rich in vitamin C',
    items: [
      { name: 'Apple', emoji: '🍎', article: 'an', color: '#F0616B', extra: 'Rich in vitamin C' },
      { name: 'Banana', emoji: '🍌', article: 'a', color: '#F2A93B', extra: 'Great source of potassium' },
      { name: 'Orange', emoji: '🍊', article: 'an', color: '#F2A93B', extra: 'Full of vitamin C' },
      { name: 'Grapes', emoji: '🍇', article: '', plural: true, color: '#6C5CE7', extra: 'Grow in bunches' },
      { name: 'Strawberry', emoji: '🍓', article: 'a', color: '#17A398', extra: 'Has seeds on the outside' },
    ],
  },
  Shapes: {
    itemLabel: 'Shape name',
    extraLabel: 'Number of sides',
    extraPh: 'e.g. 3',
    items: [
      { name: 'Circle', emoji: '⚪', article: 'a', color: '#3AA0E8', extra: '0 sides' },
      { name: 'Square', emoji: '🟧', article: 'a', color: '#F2A93B', extra: '4 sides' },
      { name: 'Triangle', emoji: '🔺', article: 'a', color: '#F0616B', extra: '3 sides' },
      { name: 'Star', emoji: '⭐', article: 'a', color: '#F2A93B', extra: '5 points' },
      { name: 'Heart', emoji: '❤️', article: 'a', color: '#F0616B', extra: '2 curves' },
    ],
  },
  Numbers: {
    itemLabel: 'Number',
    extraLabel: 'Counting objects',
    extraPh: 'e.g. 🍎🍎🍎',
    items: [
      { name: 'One', emoji: '1️⃣', article: '', color: '#F2A93B', extra: '🍎' },
      { name: 'Two', emoji: '2️⃣', article: '', color: '#F2A93B', extra: '🍎🍎' },
      { name: 'Three', emoji: '3️⃣', article: '', color: '#F2A93B', extra: '🍎🍎🍎' },
      { name: 'Four', emoji: '4️⃣', article: '', color: '#F2A93B', extra: '🍎🍎🍎🍎' },
      { name: 'Five', emoji: '5️⃣', article: '', color: '#F2A93B', extra: '🍎🍎🍎🍎🍎' },
    ],
  },
  Animals: {
    itemLabel: 'Animal name',
    extraLabel: 'Sound it makes',
    extraPh: 'e.g. Roar!',
    items: [
      { name: 'Bear', emoji: '🐻', article: 'a', color: '#F0616B', extra: 'Growl!' },
      { name: 'Lion', emoji: '🦁', article: 'a', color: '#F2A93B', extra: 'Roar!' },
      { name: 'Elephant', emoji: '🐘', article: 'an', color: '#5B6480', extra: 'Toot!' },
      { name: 'Rabbit', emoji: '🐰', article: 'a', color: '#F0616B', extra: 'Squeak!' },
      { name: 'Dog', emoji: '🐶', article: 'a', color: '#F2A93B', extra: 'Woof!' },
    ],
  },
  Alphabet: {
    itemLabel: 'Letter',
    extraLabel: 'Example word',
    extraPh: 'e.g. A is for Apple',
    items: [
      { name: 'A', emoji: '🅰️', article: '', color: '#6C5CE7', extra: 'A is for Apple' },
      { name: 'B', emoji: '🅱️', article: '', color: '#6C5CE7', extra: 'B is for Ball' },
      { name: 'C', emoji: '🇨', article: '', color: '#6C5CE7', extra: 'C is for Cat' },
      { name: 'D', emoji: '🇩', article: '', color: '#6C5CE7', extra: 'D is for Dog' },
      { name: 'E', emoji: '🇪', article: '', color: '#6C5CE7', extra: 'E is for Egg' },
    ],
  },
  Colors: {
    itemLabel: 'Color name',
    extraLabel: 'Where you see it',
    extraPh: 'e.g. Sunny sky',
    items: [
      { name: 'Red', emoji: '🔴', article: '', color: '#F0616B', extra: 'Fire trucks' },
      { name: 'Blue', emoji: '🔵', article: '', color: '#3AA0E8', extra: 'Sunny sky' },
      { name: 'Yellow', emoji: '🟡', article: '', color: '#F2A93B', extra: 'The sun' },
      { name: 'Green', emoji: '🟢', article: '', color: '#5FB85A', extra: 'Grass' },
      { name: 'Purple', emoji: '🟣', article: '', color: '#6C5CE7', extra: 'Grapes' },
    ],
  },
  Vehicles: {
    itemLabel: 'Vehicle name',
    extraLabel: 'Sound it makes',
    extraPh: 'e.g. Vroom vroom!',
    items: [
      { name: 'Car', emoji: '🚗', article: 'a', color: '#5B6480', extra: 'Vroom vroom!' },
      { name: 'Bus', emoji: '🚌', article: 'a', color: '#F2A93B', extra: 'Honk honk!' },
      { name: 'Truck', emoji: '🚚', article: 'a', color: '#3AA0E8', extra: 'Rumble!' },
      { name: 'Bike', emoji: '🚲', article: 'a', color: '#5FB85A', extra: 'Ring ring!' },
      { name: 'Plane', emoji: '✈️', article: 'a', color: '#3AA0E8', extra: 'Whoosh!' },
    ],
  },
  Words: {
    itemLabel: 'Word',
    extraLabel: 'Used in a sentence',
    extraPh: 'e.g. I like to run.',
    items: [
      { name: 'Cat', emoji: '🐱', article: 'a', color: '#F0616B', extra: 'The cat is soft.' },
      { name: 'Sun', emoji: '☀️', article: 'a', color: '#F2A93B', extra: 'The sun is bright.' },
      { name: 'Big', emoji: '🐘', article: '', color: '#5B6480', extra: 'The elephant is big.' },
      { name: 'Run', emoji: '🏃', article: '', color: '#17A398', extra: 'I like to run.' },
      { name: 'Happy', emoji: '😊', article: '', color: '#F2A93B', extra: 'I feel happy.' },
    ],
  },
  More: {
    itemLabel: 'Item name',
    extraLabel: 'Extra detail',
    extraPh: 'e.g. Something fun',
    items: [{ name: 'Untitled', emoji: '✨', article: '', color: '#A5A2BC', extra: '' }],
  },
};

export const TEMPLATE_NAMES = Object.keys(TEMPLATES);

const FALLBACK_TEMPLATE: Template = TEMPLATES.More as Template;

export function templateOf(name: string): Template {
  return TEMPLATES[name] ?? FALLBACK_TEMPLATE;
}


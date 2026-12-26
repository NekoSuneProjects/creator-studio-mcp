/** The creativity slider, 10% to 100%, with plain words for what it means. */
export const creativityText = n => n <= 20 ? 'Almost the same. Only cleaner.' : n <= 45 ? 'Small changes. The layout stays the same.' : n <= 70 ? 'New details and style. The main shapes stay.' : 'Big changes. It keeps your idea, not every line.';
export function creativity(b, def) { b.range('creative', 'Creativity', 10, 100, def, '%'); b.info('level', creativityText(b.v.creative), 'That means'); }

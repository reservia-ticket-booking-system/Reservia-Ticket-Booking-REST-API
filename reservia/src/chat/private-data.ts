const HIDDEN = '[hidden]';

const PRIVATE_DATA = [
  /[^\s@<>(),;]+@[^\s@<>(),;]+\.[^\s@<>(),;]+/g,
  /(?:\+?(?:88|৮৮)[\s-]?)?[0০][\s-]?[1১][\s-]?[3-9৩-৯](?:[\s-]?[\d০-৯]){8}/g,
  /\bRSV-[A-Z0-9]{4}-[A-Z0-9]{4}\b/gi,
  /\b(?=[A-Z]*\d)(?=\d*[A-Z])[A-Z0-9]{10}\b/gi,
];

export function hidePrivateData(text: string): string {
  return PRIVATE_DATA.reduce(
    (result, pattern) => result.replace(pattern, HIDDEN),
    text,
  );
}

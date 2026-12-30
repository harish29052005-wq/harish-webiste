/**
 * Link props that open a new message addressed to `email`. Phones have a mail app for mailto: links;
 * on computers those often do nothing, so the message opens in Gmail in a new tab.
 */
export const emailLink = (email: string) =>
  window.matchMedia('(pointer: coarse)').matches
    ? { href: `mailto:${email}` }
    : { href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`, target: '_blank', rel: 'noopener' }

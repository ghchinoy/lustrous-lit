import { css } from "lit";
import { lustrousTextWrap, lustrousType } from "../theme/theme.js";

/**
 * Shared form field label, header, supporting message, and counter chrome
 * for `<lustrous-text-input>`, `<lustrous-text-area>`, and `<lustrous-select>`.
 *
 * Labels and supporting/error messages wrap by default (WCAG 2.2 SC 1.4.4 / SC 1.4.10 / SC 3.3.1)
 * while captions and character counters stay top-aligned and non-shrinking.
 */
export const formFieldChromeStyles = css`
  .header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--lustrous-space-s);
    color: var(--lustrous-color-on-surface-variant);
    ${lustrousType("body-small")}
  }
  label {
    flex: 1 1 auto;
    ${lustrousTextWrap}
    color: var(--lustrous-color-on-surface);
    ${lustrousType("body-small-emphasized")}
  }
  .disabled label,
  .disabled .caption {
    color: var(--lustrous-color-state-disabled-label);
  }
  .required {
    margin-inline-start: var(--lustrous-space-xs);
    color: var(--lustrous-color-error);
  }
  .caption {
    flex-shrink: 0;
    text-align: end;
    white-space: nowrap;
  }

  .supporting {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--lustrous-space-s);
    color: var(--lustrous-color-on-surface-variant);
    ${lustrousType("body-small")}
  }
  .message {
    flex: 1 1 auto;
    ${lustrousTextWrap}
  }
  .message.is-error {
    color: var(--lustrous-color-error);
  }
  .counter {
    flex-shrink: 0;
    margin-inline-start: auto;
    text-align: end;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .counter.over {
    color: var(--lustrous-color-error);
  }
`;

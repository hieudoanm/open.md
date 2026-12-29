# Colour System

A unified colour system designed for light and dark interfaces, using OKLCH for
perceptual consistency and partial compatibility with DaisyUI's theme schema.

## 1. Design Principles

- **Perceptual consistency:** Use OKLCH rather than HSL to create more
  consistent lightness and saturation relationships.
- **Semantic consistency:** Preserve colour meaning across themes (red = error,
  green = success, yellow = warning, blue = information).
- **Controlled contrast:** Use different luminance levels for backgrounds,
  surfaces and text.
- **Theme adaptability:** Maintain consistent hue relationships while adjusting
  lightness and chroma between light and dark themes.
- **Neutral foundation:** Avoid pure black (`#000000`) and pure white
  (`#FFFFFF`) in the interface palette.
- **Scalability:** Separate primitive colours from semantic roles and
  component-level design tokens.

### Colour Model

Use OKLCH:

`oklch(L C H)`

| Parameter | Description               | Range               |
| --------- | ------------------------- | ------------------- |
| L         | Perceptual lightness      | 0–100%              |
| C         | Chroma (colour intensity) | 0–approximately 0.4 |
| H         | Hue angle                 | 0–360°              |

Hue should remain relatively consistent between themes. Lightness and chroma can
change to maintain appropriate contrast.

## 2. Primary Colour Palette

### Dark Theme

| Category         | Base 100 | Base 200 | Base 300 |
| ---------------- | -------- | -------- | -------- |
| Background Color | #181A20  | #20232B  | #292D37  |
| Text Color       | #E6E8ED  | #B0B5C0  | #7D8492  |

| Colors | Primary | Secondary | Accent  |
| ------ | ------- | --------- | ------- |
| Red    | #F06B75 | #D95764   | #FF9299 |
| Orange | #F39A62 | #D9824D   | #FFB783 |
| Yellow | #EAC66B | #D4AE4F   | #F8D98A |
| Green  | #75C99A | #56AB7D   | #9AE0B5 |
| Blue   | #6FA8F5 | #5289D8   | #94C1FF |
| Purple | #AC91F5 | #9274DD   | #C4AEFF |

### Light Theme

| Category         | Base 100 | Base 200 | Base 300 |
| ---------------- | -------- | -------- | -------- |
| Background Color | #F5F6F8  | #EDEFF3  | #E3E7ED  |
| Text Color       | #20242C  | #505967  | #778190  |

| Colors | Primary | Secondary | Accent  |
| ------ | ------- | --------- | ------- |
| Red    | #C13B49 | #A93643   | #F6DDE0 |
| Orange | #AD4F1D | #984718   | #FBE7D9 |
| Yellow | #8A6A12 | #70550D   | #F7EECF |
| Green  | #287A50 | #20623F   | #DCEFE4 |
| Blue   | #2869B2 | #20558F   | #DCEAFF |
| Purple | #7050B5 | #5B4097   | #EAE2FA |

## 3. Semantic Colour Mapping

These are functional roles, separate from the six-colour palette.

| DaisyUI Role | Colour Family | Purpose                                   |
| ------------ | ------------- | ----------------------------------------- |
| Primary      | Blue          | Main actions and interactive elements     |
| Secondary    | Purple        | Secondary actions and supporting elements |
| Accent       | Green         | Highlights and selected elements          |
| Neutral      | Gray          | Neutral components and surfaces           |
| Info         | Blue          | Informational messages                    |
| Success      | Green         | Successful states                         |
| Warning      | Yellow        | Warnings and cautions                     |
| Error        | Red           | Errors and destructive states             |

Orange remains available as an additional colour family for custom warning
levels, labels and categorisation.

## 4. Surface and Text Hierarchy

### Background hierarchy

| Token    | Dark Theme | Light Theme | Usage                               |
| -------- | ---------- | ----------- | ----------------------------------- |
| Base 100 | #181A20    | #F5F6F8     | Main application background         |
| Base 200 | #20232B    | #EDEFF3     | Panels, sidebars and containers     |
| Base 300 | #292D37    | #E3E7ED     | Elevated surfaces, inputs and cards |

### Text hierarchy

| Token          | Dark Theme | Light Theme | Usage                         |
| -------------- | ---------- | ----------- | ----------------------------- |
| Base Content   | #E6E8ED    | #20242C     | Primary text                  |
| Secondary Text | #B0B5C0    | #505967     | Supporting text               |
| Muted Text     | #7D8492    | #778190     | Metadata and secondary labels |

Text colours should be checked against their actual background using WCAG
contrast ratios. Muted text should not automatically be used for normal-sized
text.

## 5. DaisyUI Theme Configuration

The following configurations use DaisyUI's standard theme variables, with
additional custom colour tokens for the extended palette.

### Light Theme

```css
@plugin 'daisyui/theme' {
  name: 'light';
  default: true;
  prefersdark: false;
  color-scheme: 'light';

  /* Base */
  --color-base-100: oklch(97.3% 0.003 264.5);
  --color-base-200: oklch(95.2% 0.006 264.5);
  --color-base-300: oklch(92.7% 0.009 258.3);
  --color-base-content: oklch(26% 0.016 264.2);

  /* Primary - Blue */
  --color-primary: oklch(51.7% 0.133 253.9);
  --color-primary-content: oklch(100% 0 0);

  /* Secondary - Purple */
  --color-secondary: oklch(51.5% 0.154 295.1);
  --color-secondary-content: oklch(100% 0 0);

  /* Accent - Green */
  --color-accent: oklch(51.9% 0.104 157.1);
  --color-accent-content: oklch(100% 0 0);

  /* Neutral */
  --color-neutral: oklch(26% 0.016 264.2);
  --color-neutral-content: oklch(97.3% 0.003 264.5);

  /* Semantic */
  --color-info: oklch(51.7% 0.133 253.9);
  --color-info-content: oklch(100% 0 0);

  --color-success: oklch(51.9% 0.104 157.1);
  --color-success-content: oklch(100% 0 0);

  --color-warning: oklch(54.2% 0.105 86.3);
  --color-warning-content: oklch(100% 0 0);

  --color-error: oklch(55.2% 0.17 18.9);
  --color-error-content: oklch(100% 0 0);

  /* Extended Palette */
  --color-red: oklch(55.2% 0.17 18.9);
  --color-orange: oklch(53.9% 0.137 45);
  --color-yellow: oklch(54.2% 0.105 86.3);
  --color-green: oklch(51.9% 0.104 157.1);
  --color-blue: oklch(51.7% 0.133 253.9);
  --color-purple: oklch(51.5% 0.154 295.1);

  /* Shape and Depth */
  --radius-selector: 0.5rem;
  --radius-field: 0.25rem;
  --radius-box: 0.5rem;
  --size-selector: 0.25rem;
  --size-field: 0.25rem;
  --border: 1px;
  --depth: 1;
  --noise: 0;
}
```

### Dark Theme

```css
@plugin 'daisyui/theme' {
  name: 'dark';
  default: false;
  prefersdark: true;
  color-scheme: 'dark';

  /* Base */
  --color-base-100: oklch(21.8% 0.012 270.8);
  --color-base-200: oklch(25.7% 0.016 269.1);
  --color-base-300: oklch(29.7% 0.019 268);
  --color-base-content: oklch(93.1% 0.007 268.5);

  /* Primary - Blue */
  --color-primary: oklch(72.5% 0.128 256.3);
  --color-primary-content: oklch(21.8% 0.012 270.8);

  /* Secondary - Purple */
  --color-secondary: oklch(72.1% 0.144 295);
  --color-secondary-content: oklch(21.8% 0.012 270.8);

  /* Accent - Green */
  --color-accent: oklch(77% 0.107 158.1);
  --color-accent-content: oklch(21.8% 0.012 270.8);

  /* Neutral */
  --color-neutral: oklch(29.7% 0.019 268);
  --color-neutral-content: oklch(93.1% 0.007 268.5);

  /* Semantic */
  --color-info: oklch(72.5% 0.128 256.3);
  --color-info-content: oklch(21.8% 0.012 270.8);

  --color-success: oklch(77% 0.107 158.1);
  --color-success-content: oklch(21.8% 0.012 270.8);

  --color-warning: oklch(83.9% 0.118 88.2);
  --color-warning-content: oklch(21.8% 0.012 270.8);

  --color-error: oklch(69.2% 0.164 17.8);
  --color-error-content: oklch(21.8% 0.012 270.8);

  /* Extended Palette */
  --color-red: oklch(69.2% 0.164 17.8);
  --color-orange: oklch(76.6% 0.129 51.9);
  --color-yellow: oklch(83.9% 0.118 88.2);
  --color-green: oklch(77% 0.107 158.1);
  --color-blue: oklch(72.5% 0.128 256.3);
  --color-purple: oklch(72.1% 0.144 295);

  /* Shape and Depth */
  --radius-selector: 0.5rem;
  --radius-field: 0.25rem;
  --radius-box: 0.5rem;
  --size-selector: 0.25rem;
  --size-field: 0.25rem;
  --border: 1px;
  --depth: 1;
  --noise: 0;
}
```

_Note: The OKLCH values above are rounded conversions or deliberate theme-role
choices. DaisyUI's standard variables are the functional tokens; the extended
palette variables are custom properties and do not automatically provide all
Primary, Secondary and Accent variants._

## 6. Design Token Guidelines

| Property          | Dark Theme                     | Light Theme                   |
| ----------------- | ------------------------------ | ----------------------------- |
| Background        | Low lightness                  | High lightness                |
| Surface hierarchy | Increasing lightness           | Decreasing lightness          |
| Primary text      | High lightness                 | Low lightness                 |
| Semantic colours  | Brighter variants              | Deeper variants               |
| Accent surfaces   | Subtle dark tints              | Pale pastel tints             |
| Borders           | Slightly lighter than surfaces | Slightly darker than surfaces |

### Contrast Requirements

Use WCAG 2.2 AA as the minimum accessibility target:

| Element                                        | Minimum Contrast |
| ---------------------------------------------- | ---------------- |
| Normal text                                    | 4.5:1            |
| Large text                                     | 3:1              |
| UI components and meaningful graphical objects | 3:1              |

### Naming Convention

Use semantic names in application components rather than hardcoded hexadecimal
values.

Examples:

- `base-100`, `base-200`, `base-300`
- `base-content`
- `primary`, `primary-content`
- `secondary`, `secondary-content`
- `accent`, `accent-content`
- `neutral`, `neutral-content`
- `info`, `success`, `warning`, `error`

For extended colour families, use custom tokens such as `--color-blue`,
`--color-red` and `--color-purple`.

## 7. Design System Goals

1. Maintain a consistent visual identity across light and dark themes.
2. Support DaisyUI's native theme and component conventions.
3. Use OKLCH as the underlying colour representation.
4. Keep semantic colour roles independent of visual presentation.
5. Ensure sufficient contrast and accessibility.
6. Make the system extensible for future components, applications and additional
   themes.

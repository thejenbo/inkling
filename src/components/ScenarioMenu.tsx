import * as stylex from '@stylexjs/stylex';
import { Link } from 'react-aria-components';
import { Heading, Text } from 'themis-ds';
import { border as borderWidth } from 'themis-ds/tokens/borderWidth.stylex';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { border as radius } from 'themis-ds/tokens/radius.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { SCENARIO_GROUPS, SCENARIOS } from '../scenarios';

/**
 * The demo menu (`?demo`, spec: Prototype: demo mode and testing): "try a scenario", under the entry screen. Each
 * scenario is a link to `?scenario=<name>`, so it opens straight into that moment and can be copied into the case
 * study. Not designed in Figma; drawn with Themis type and tokens. It lives only here, so the party screens look
 * exactly like the real thing.
 */
export function ScenarioMenu() {
  return (
    <section {...stylex.props(styles.root)} aria-labelledby="scenario-menu-title" data-testid="scenario-menu">
      <Heading level={2} size="base" id="scenario-menu-title">
        try a scenario
      </Heading>
      <Text variant="caption">Jump straight into a moment of a party, with pretend friends.</Text>
      {SCENARIO_GROUPS.map((group) => (
        <div key={group} {...stylex.props(styles.group)}>
          <Heading level={3} size="xs">
            {group}
          </Heading>
          <ul {...stylex.props(styles.list)}>
            {SCENARIOS.filter((s) => s.group === group).map((s) => (
              <li key={s.name}>
                <Link href={`?scenario=${s.name}`} {...stylex.props(styles.link)} data-testid={`scenario-${s.name}`}>
                  <span {...stylex.props(styles.title)}>{s.title}</span>
                  <span {...stylex.props(styles.description)}>{s.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

const styles = stylex.create({
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.xs,
    paddingTop: spacing.md,
  },
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.xs,
    paddingTop: spacing.xs,
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.xs,
    margin: 0,
    padding: 0,
    listStyle: 'none',
  },
  link: {
    display: 'flex',
    flexDirection: 'column',
    gap: spacing['3xs'],
    paddingBlock: spacing.xs,
    paddingInline: spacing.sm,
    borderWidth: borderWidth.widthSm,
    borderStyle: 'solid',
    borderColor: color.border,
    borderRadius: radius.radiusMd,
    backgroundColor: {
      default: color.background,
      ':is([data-hovered], [data-pressed])': color.backgroundHover,
    },
    color: color.text,
    textDecorationLine: 'none',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    outline: 'none',
    ':focus-visible': {
      outlineStyle: 'solid',
      outlineWidth: borderWidth.widthFocusRing,
      outlineColor: color.border,
      outlineOffset: '2px',
    },
  },
  title: {
    fontFamily: fontTheme.familyHeading,
    fontWeight: font.weightSemibold,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
  },
  description: {
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
  },
});

import * as stylex from '@stylexjs/stylex';
import { Modal } from 'themis-ds';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import { PartyButton } from './PartyButton';

/**
 * "How do parties work?" with the copy from Figma. First pass: text only. The step icons and Hue popping over the
 * title bar come with the modal's own build step.
 */
export function HowItWorksModal({ isOpen, onOpenChange }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      title="How do parties work?"
      actions={(close) => (
        <PartyButton voice="inkling" onPress={close}>
          Okay, got it!
        </PartyButton>
      )}
    >
      <ol {...stylex.props(styles.steps)}>
        {STEPS.map((step) => (
          <li key={step.title}>
            <p {...stylex.props(styles.title)}>{step.title}</p>
            <p {...stylex.props(styles.body)}>{step.body}</p>
          </li>
        ))}
      </ol>
      <p {...stylex.props(styles.footer)}>No sign-ups, no fuss. Just share the link!</p>
    </Modal>
  );
}

const STEPS = [
  { title: 'One page, many takes.', body: 'Everyone gets the same page, but you get to make your copy your own.' },
  {
    title: 'No rush… mostly.',
    body: 'Tap “i’m done” when you’re happy. Once half the crew’s done, it’s a two minute wrap-up.',
  },
  {
    title: 'The big reveal!',
    body: 'Each page gets its time to shine at the end of the round. Send some love to everyone’s pages!',
  },
  {
    title: 'Up for another round?',
    body: 'Someone new picks the next page, and off you go again. The party doesn’t stop ’til everyone drops.',
  },
];

const styles = stylex.create({
  steps: {
    listStyleType: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: spacing.md,
  },
  title: {
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontWeight: font.weightBold,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
  body: {
    margin: 0,
    fontFamily: fontTheme.familyBody,
    fontSize: font.sizeSm,
    lineHeight: font.lineHeightSm,
    color: color.text,
  },
  footer: {
    margin: 0,
    marginTop: spacing.md,
    textAlign: 'center',
    fontFamily: fontTheme.familyBody,
    fontWeight: font.weightBold,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
    color: color.text,
  },
});

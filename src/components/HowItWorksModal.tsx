import * as stylex from '@stylexjs/stylex';
import { Modal } from 'themis-ds';
import { color } from 'themis-ds/tokens/colorTheme.stylex';
import { font as fontTheme } from 'themis-ds/tokens/fontTheme.stylex';
import { spacing } from 'themis-ds/tokens/spacing.stylex';
import { font } from 'themis-ds/tokens/typography.stylex';

import artDisplay from '../assets/how-it-works/art-display.svg';
import clock from '../assets/how-it-works/clock.svg';
import flowers from '../assets/how-it-works/flowers.svg';
import roundTwo from '../assets/how-it-works/round-two.svg';
import { PartyButton } from './PartyButton';

/** Figma "How do parties work?": four steps, each with Jenny's illustration beside it. */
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
          <li key={step.title} {...stylex.props(styles.step)}>
            <img src={step.art.src} alt="" width={48} height={step.art.height} {...stylex.props(styles.art)} />
            <div {...stylex.props(styles.text)}>
              <p {...stylex.props(styles.title)}>{step.title}</p>
              <p {...stylex.props(styles.body)}>{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
      <p {...stylex.props(styles.footer)}>No sign-ups, no fuss. Just share the link!</p>
    </Modal>
  );
}

const STEPS = [
  {
    title: 'One page, many takes.',
    body: 'Everyone gets the same page, but you get to make your copy your own.',
    art: { src: flowers, height: 51.24 },
  },
  {
    title: 'No rush… mostly.',
    art: { src: clock, height: 46.79 },
    body: 'Tap “i’m done” when you’re happy. Once half the crew’s done, it’s a two minute wrap-up.',
  },
  {
    title: 'The big reveal!',
    art: { src: artDisplay, height: 57.79 },
    body: 'Each page gets its time to shine at the end of the round. Send some love to everyone’s pages!',
  },
  {
    title: 'Up for another round?',
    art: { src: roundTwo, height: 56 },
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
    gap: spacing.sm,
  },
  // Figma: each illustration 48px wide at the top left of its step, 16px from the text.
  step: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  art: {
    display: 'block',
    flexShrink: 0,
    width: '48px',
    height: 'auto',
  },
  text: {
    flexGrow: 1,
    minWidth: 0,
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
    marginTop: spacing.sm,
    textAlign: 'center',
    fontFamily: fontTheme.familyBody,
    fontWeight: font.weightBold,
    fontSize: font.sizeCaption,
    lineHeight: font.lineHeightCaption,
    color: color.text,
  },
});

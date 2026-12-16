import { Button, Heading, Text } from 'themis-ds';

export function App() {
  return (
    <main style={{ padding: 32, display: 'grid', gap: 16, justifyItems: 'start' }}>
      <Heading level={1}>Inkling</Heading>
      <Text>A coloring book, built on Themis.</Text>
      <Button>Start coloring</Button>
    </main>
  );
}

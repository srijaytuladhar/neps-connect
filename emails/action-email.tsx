import { Body, Button, Container, Head, Heading, Html, Link, Preview, Text } from "react-email";

export interface ActionEmailProps {
  locale: string;
  heading: string;
  body: string;
  buttonLabel: string;
  url: string;
  footer: string;
}

/** One layout for every "here is a link" email. Strings are translated by the caller. */
export function ActionEmail({ locale, heading, body, buttonLabel, url, footer }: ActionEmailProps) {
  return (
    <Html lang={locale}>
      <Head />
      <Preview>{body}</Preview>
      <Body style={{ fontFamily: "system-ui, sans-serif", backgroundColor: "#f5f5f5" }}>
        <Container style={{ backgroundColor: "#ffffff", padding: "24px", borderRadius: "8px" }}>
          <Heading style={{ fontSize: "20px" }}>{heading}</Heading>
          <Text>{body}</Text>
          <Button
            href={url}
            style={{
              backgroundColor: "#171717",
              color: "#ffffff",
              padding: "12px 20px",
              borderRadius: "8px",
            }}
          >
            {buttonLabel}
          </Button>
          <Text style={{ fontSize: "12px", color: "#737373", wordBreak: "break-all" }}>
            <Link href={url}>{url}</Link>
          </Text>
          <Text style={{ fontSize: "12px", color: "#737373" }}>{footer}</Text>
        </Container>
      </Body>
    </Html>
  );
}

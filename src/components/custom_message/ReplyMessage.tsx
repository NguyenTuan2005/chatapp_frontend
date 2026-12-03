import Card from "react-bootstrap/Card";

export interface ReplyMessageProps {
  replyTo: {
    senderName: string;
    content: string;
  };
  content: string;
  time: string;
  onQuoteClick?: () => void;
}

export function ReplyMessage({ replyTo, content, time, onQuoteClick }: ReplyMessageProps) {
  const Quote = onQuoteClick ? "button" : "div";

  return (
    <Card className="border-0 shadow-sm mw-100" style={{ width: "fit-content", minWidth: 120 }}>
      <Card.Body className="p-3">
        <Quote
          type={onQuoteClick ? "button" : undefined}
          onClick={onQuoteClick}
          className="d-block w-100 text-start px-3 py-2 rounded-1 bg-body-secondary border-top-0 border-end-0 border-bottom-0 border-start border-4 border-primary"
        >
          <span className="d-block text-truncate small fw-semibold text-body-emphasis">
            {replyTo.senderName}
          </span>
          <span className="d-block text-truncate small text-secondary">{replyTo.content}</span>
        </Quote>

        <Card.Text className="mt-2 mb-1 text-break" style={{ whiteSpace: "pre-wrap" }}>
          {content}
        </Card.Text>
        <small className="d-block text-secondary">{time}</small>
      </Card.Body>
    </Card>
  );
}
import ReactMarkdown from 'react-markdown'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'

export default function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{ table: (props) => <div className="table-scroll"><table>{props.children}</table></div> }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}

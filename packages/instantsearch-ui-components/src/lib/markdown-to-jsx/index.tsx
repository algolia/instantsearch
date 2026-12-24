/* @jsx h */
/**
 * markdown-to-jsx is a fork of
 * [simple-markdown v0.2.2](https://github.com/Khan/simple-markdown)
 * from Khan Academy. Thank you Khan devs for making such an awesome
 * and extensible parsing infra... without it, half of the
 * optimizations here wouldn't be feasible. 🙏🏼
 */
import type { ComponentChildren, ElementType, Pragma } from '../../types';

/**
 * Analogous to `node.y`. Please note that the values here may change at any time,
 * so do not hard code against the value directly.
 */
const RULE_TYPE_NAMES = (
  'blockQuote breakLine breakThematic codeBlock codeFenced codeInline footnote ' +
  'footnoteReference gfmTask heading headingSetext htmlComment image link ' +
  'linkAngleBraceStyleDetector linkBareUrlDetector linkMailtoDetector ' +
  'newlineCoalescer orderedList paragraph ref refImage refLink table ' +
  'tableSeparator text textBolded textEmphasized textEscaped textMarked ' +
  'textStrikethroughed unorderedList unfinished'
).split(' ');

// Values are stable string identifiers (the removed rules leave gaps at 11
// and 13). Tests use the names themselves for easier debugging.
type RuleTypeMap = {
  blockQuote: '0';
  breakLine: '1';
  breakThematic: '2';
  codeBlock: '3';
  codeFenced: '4';
  codeInline: '5';
  footnote: '6';
  footnoteReference: '7';
  gfmTask: '8';
  heading: '9';
  headingSetext: '10';
  htmlComment: '12';
  image: '14';
  link: '15';
  linkAngleBraceStyleDetector: '16';
  linkBareUrlDetector: '17';
  linkMailtoDetector: '18';
  newlineCoalescer: '19';
  orderedList: '20';
  paragraph: '21';
  ref: '22';
  refImage: '23';
  refLink: '24';
  table: '25';
  tableSeparator: '26';
  text: '27';
  textBolded: '28';
  textEmphasized: '29';
  textEscaped: '30';
  textMarked: '31';
  textStrikethroughed: '32';
  unorderedList: '33';
  unfinished: '34';
};
export const RuleType: RuleTypeMap = {} as RuleTypeMap;
RULE_TYPE_NAMES.forEach((name, index) => {
  (RuleType as any)[name] = String(
    index < 11 ? index : index + (index > 11 ? 2 : 1)
  );
});

if (process.env.NODE_ENV === 'test') {
  RULE_TYPE_NAMES.forEach((name) => ((RuleType as any)[name] = name));
}

export type RuleType = RuleTypeMap[keyof RuleTypeMap];

type Priority = 0 | 1 | 2 | 3 | 4;

/** TODO: Drop for React 16? */
const ATTRIBUTE_TO_JSX_PROP_MAP = [
  'allowFullScreen',
  'allowTransparency',
  'autoComplete',
  'autoFocus',
  'autoPlay',
  'cellPadding',
  'cellSpacing',
  'charSet',
  'classId',
  'colSpan',
  'contentEditable',
  'contextMenu',
  'crossOrigin',
  'encType',
  'formAction',
  'formEncType',
  'formMethod',
  'formNoValidate',
  'formTarget',
  'frameBorder',
  'hrefLang',
  'inputMode',
  'keyParams',
  'keyType',
  'marginHeight',
  'marginWidth',
  'maxLength',
  'mediaGroup',
  'minLength',
  'noValidate',
  'radioGroup',
  'readOnly',
  'rowSpan',
  'spellCheck',
  'srcDoc',
  'srcLang',
  'srcSet',
  'tabIndex',
  'useMap',
].reduce(
  (obj, x) => {
    (obj as any)[x.toLowerCase()] = x;
    return obj;
  },
  { class: 'className', for: 'htmlFor' }
);

const namedCodesToUnicode = {
  amp: '\u0026',
  apos: '\u0027',
  gt: '\u003e',
  lt: '\u003c',
  nbsp: '\u00a0',
  quot: '\u201c',
} as const;

const ATTRIBUTES_TO_SANITIZE = [
  'src',
  'href',
  'data',
  'formAction',
  'srcDoc',
  'action',
];

/**
 * the attribute extractor regex looks for a valid attribute name,
 * followed by an equal sign (whitespace around the equal sign is allowed), followed
 * by one of the following:
 *
 * 1. a single quote-bounded string, e.g. 'foo'
 * 2. a double quote-bounded string, e.g. "bar"
 * 3. an interpolation, e.g. {something}
 *
 * JSX can be be interpolated into itself and is passed through the compiler using
 * the same options and setup as the current run.
 *
 * <Something c={<SomeOtherThing />} />
 *                      ==================
 *                              ↳ c: [<SomeOtherThing />]
 *
 * Otherwise, interpolations are handled as strings or simple booleans
 * unless HTML syntax is detected.
 *
 * <Something color={green} disabled={true} />
 *                   =====            ====
 *                     ↓                ↳ disabled: true
 *                     ↳ color: "green"
 *
 * Numbers are not parsed at this time due to complexities around int, float,
 * and the upcoming bigint functionality that would make handling it unwieldy.
 * Parse the string in your component as desired.
 *
 * <Something someBigNumber={123456789123456789} />
 *                           ==================
 *                                   ↳ someBigNumber: "123456789123456789"
 */
const ATTR_EXTRACTOR_R =
  /([\w:-]+)(?:\s*=\s*(?:(["'])(?:\\.|(?!\2)[\s\S])*\2|\{(?:\\.|{[^}]*}|[^}])*\}))?/gi;

/** TODO: Write explainers for each of these */

const BLOCK_END_R = /\n{2,}$/;
const BLOCKQUOTE_R = /^(\s*>[\s\S]*?)(?=\n\n|$)/;
const BLOCKQUOTE_TRIM_LEFT_MULTILINE_R = /^ *> ?/gm;
const BLOCKQUOTE_ALERT_R = /^(?:\[!([^\]]*)\]\n)?([\s\S]*)/;
const BREAK_LINE_R = /^ {2,}\n/;
const BREAK_THEMATIC_R = /^(?:([-*_])( *\1){2,}) *(?:\n *)+\n/;
const CODE_BLOCK_FENCED_R =
  /^ {0,3}(`{3,}|~{3,}) *(\S+)? *([^\n]*)?\n([\s\S]*?)(?:\1\n?|$)/;
const CODE_BLOCK_R = /^(?: {4}[^\n]+\n*)+(?:\n *)+\n?/;
const CODE_INLINE_R = /^(`+)((?:\\`|(?!\1)[\s\S])+)(?:\1|$)/;
const CONSECUTIVE_NEWLINE_R = /^(?:\n *)*\n/;

/**
 * Matches footnotes on the format:
 *
 * [^key]: value
 *
 * Matches multiline footnotes
 *
 * [^key]: row
 * row
 * row
 *
 * And empty lines in indented multiline footnotes
 *
 * [^key]: indented with
 *     row
 *
 *     row
 *
 * Explanation:
 *
 * 1. Look for the starting tag, eg: [^key]
 *    ^\[\^([^\]]+)]
 *
 * 2. The first line starts with a colon, and continues for the rest of the line
 *   :(.*)
 *
 * 3. Parse as many additional lines as possible. Matches new non-empty lines that doesn't begin with a new footnote definition.
 *    (\n(?!\[\^).+)
 *
 * 4. ...or allows for repeated newlines if the next line begins with at least four whitespaces.
 *    (\n+ {4,}.*)
 */
const FOOTNOTE_R = /^\[\^([^\]]+)](:(.*)((\n+ {4,}.*)|(\n(?!\[\^).+))*)/;

const FOOTNOTE_REFERENCE_R = /^\[\^([^\]]+)]/;
const FRONT_MATTER_R = /^---[ \t]*\n[\s\S]*\n---[ \t]*\n/;
const GFM_TASK_R = /^\s*?\[(x|\s)\]/;
const HEADING_R = /^ *(#{1,6}) *([^\n]+?)(?: +#*)?(?:\n *)*(?:\n|$)/;
const HEADING_SETEXT_R = /^([^\n]+)\n *([=-])\2{2,} *\n/;

/**
 * Explanation:
 *
 * 1. Look for a starting tag, preceded by any amount of spaces
 *    ^ *<
 *
 * 2. Capture the tag name (capture 1)
 *    ([^ >/]+)
 *
 * 3. Ignore a space after the starting tag and capture the attribute portion of the tag (capture 2)
 *     ?([^>]*)>
 *
 * 4. Ensure a matching closing tag is present in the rest of the input string
 *    (?=[\s\S]*<\/\1>)
 *
 * 5. Capture everything until the matching closing tag -- this might include additional pairs
 *    of the same tag type found in step 2 (capture 3)
 *    ((?:[\s\S]*?(?:<\1[^>]*>[\s\S]*?<\/\1>)*[\s\S]*?)*?)<\/\1>
 *
 * 6. Capture excess newlines afterward
 *    \n*
 */
const HTML_BLOCK_ELEMENT_R =
  /^ *(?!<[a-z][^ >/]* ?\/>)<([a-z][^ >/]*) ?(?:[^>]*[^/])?>(?:\s*(?:<\1[^>]*?>[\s\S]*?<\/\1>|(?!<\1\b)[\s\S])*?)<\/\1>(?!<\/\1>)/i;

const HTML_CHAR_CODE_R = /&([a-z\d]+|#\d{1,6}|#x[0-9a-f]{1,6});/gi;

const HTML_COMMENT_R = /^<!--[\s\S]*?-->/;

/**
 * borrowed from React 15(https://github.com/facebook/react/blob/894d20744cba99383ffd847dbd5b6e0800355a5c/src/renderers/dom/shared/HTMLDOMPropertyConfig.js)
 */
const HTML_CUSTOM_ATTR_R = /^(data|aria|x)-[a-z_][a-z\d_.-]*$/;

const HTML_SELF_CLOSING_ELEMENT_R =
  /^ *<([a-z][a-z\d:]*)(?:\s+(?:<.*?>|[^>])*)?\/?>(?!<\/\1>)/i;
const INTERPOLATION_R = /^\{.*\}$/;
/**
 * Chinese, Japanese and Korean characters and punctuation. CJK prose has no
 * spaces between words, so a bare URL ends at the first of these rather than
 * running on into the rest of the sentence.
 */
const CJK_CHARS =
  '\\u2e80-\\u9fff\\uac00-\\ud7af\\uf900-\\ufaff\\uff00-\\uffef';
const LINK_AUTOLINK_BARE_URL_R = new RegExp(
  `^(https?://[^\\s<${CJK_CHARS}]+[^<.,:;"')\\]\\s${CJK_CHARS}])`
);
const LINK_AUTOLINK_R = /^<([^ >]+[:@\/][^ >]+)>/;
const CAPTURE_LETTER_AFTER_HYPHEN = /-([a-z])?/gi;
const NP_TABLE_R =
  /^(\|.*)\n(?: *(\|? *[-:]+ *\|[-| :]*)\n((?:.*\|.*\n)*))?\n?/;
const REFERENCE_IMAGE_OR_LINK = /^\[([^\]]*)\]:\s+<?([^\s>]+)>?\s*("([^"]*)")?/;
const REFERENCE_IMAGE_R = /^!\[([^\]]*)\] ?\[([^\]]*)\]/;
const REFERENCE_LINK_R = /^\[([^\]]*)\] ?\[([^\]]*)\]/;
const SHOULD_RENDER_AS_BLOCK_R = /\n|^[-*]\s|^#|^ {2,}|^-{2,}|^>\s/;
const TABLE_TRIM_PIPES = /(^ *\||\| *$)/g;

/**
 * Ensure there's at least one more instance of the delimiter later
 * in the current sequence.
 */
const LOOKAHEAD = '(?=[\\s\\S]+?\\1)';

/**
 * For inline formatting, this partial attempts to ignore characters that
 * may appear in nested formatting that could prematurely trigger detection
 * and therefore miss content that should have been included.
 */
const INLINE_SKIP_R =
  '((?:\\[.*?\\][([].*?[)\\]]|<.*?>(?:.*?<.*?>)?|`.*?`|\\\\\\1|[\\s\\S])+?)';

/**
 * Detect a sequence like **foo** or __foo__. Note that bold has a higher priority
 * than emphasized to support nesting of both since they share a delimiter.
 */
const TEXT_BOLD_R = new RegExp(
  `^([*_])\\1(?=\\S|[\\s\\S]+?\\1\\1)${INLINE_SKIP_R}(?:\\1\\1(?!\\1)|\\1?$)`
);

/**
 * Detect a sequence like *foo* or _foo_.
 */
const TEXT_EMPHASIZED_R = new RegExp(
  `^([*_])${LOOKAHEAD}${INLINE_SKIP_R}\\1(?!\\1)`
);

/**
 * Detect a sequence like ==foo==.
 */
const TEXT_MARKED_R = new RegExp(`^(==)${LOOKAHEAD}${INLINE_SKIP_R}\\1`);

/**
 * Detect a sequence like ~~foo~~.
 */
const TEXT_STRIKETHROUGHED_R = new RegExp(
  `^(~~)(?=\\S|[\\s\\S]+?\\1)${INLINE_SKIP_R}(?:\\1|~?$)`
);

/**
 * A link, image or marker that ends the text before it is complete, like
 * `[docs](https://exa`, `![shoe](https://cdn` or a lone `**`.
 */
const UNFINISHED_R = /^(?:(!?)\[([^[\]\n]*)(?:\]\([^)\n]*)?|[*_~`]{1,2})$/;

/**
 * Special case for shortcodes like :big-smile: or :emoji:
 */
const SHORTCODE_R = /^(:[\w-]+:)/;

const TEXT_ESCAPED_R = /^\\([^0-9A-Za-z\s])/;
const UNESCAPE_R = /\\([^0-9A-Za-z\s])/g;

/**
 * Always take the first character, then eagerly take text until a double space
 * (potential line break) or some markdown-like punctuation is reached.
 */
const TEXT_PLAIN_R = /^[\s\S](?:(?!  \n|\d\.|http)[^=*_~\n:<`\\[!-])*/;

const TRIM_STARTING_NEWLINES = /^\n+/;

const LIST_LOOKBEHIND_R = /(?:^|\n)( *)$/;

// recognize a `*` `-`, `+`, `1.`, `2.`... list bullet
const ORDERED_LIST_ITEM_PREFIX_R = /^( *)(\d+\.) +/;
const UNORDERED_LIST_ITEM_PREFIX_R = /^( *)([*+-]) +/;
const ORDERED_LIST_ITEM_R =
  /^( *)(\d+\.) +[^\n]*(?:\n(?!\1\d+\. )[^\n]*)*(\n|$)/gm;
const UNORDERED_LIST_ITEM_R =
  /^( *)([*+-]) +[^\n]*(?:\n(?!\1[*+-] )[^\n]*)*(\n|$)/gm;
const ORDERED_LIST_R =
  /^( *)(\d+\.) [\s\S]+?(?:\n{2,}(?! )(?!\1\d+\. (?!\d+\. ))\n*|\s*\n*$)/;
const UNORDERED_LIST_R =
  /^( *)([*+-]) [\s\S]+?(?:\n{2,}(?! )(?!\1[*+-] (?![*+-] ))\n*|\s*\n*$)/;

const NON_PARAGRAPH_BLOCK_SYNTAXES = [
  BLOCKQUOTE_R,
  CODE_BLOCK_FENCED_R,
  CODE_BLOCK_R,
  HEADING_R,
  HEADING_SETEXT_R,
  NP_TABLE_R,
  ORDERED_LIST_R,
  UNORDERED_LIST_R,
];

function matchParagraph(source: string, state: MarkdownToJSX.State) {
  if (state.n || state.m) return null;

  let match = '';
  let start = 0;
  for (;;) {
    const nl = source.indexOf('\n', start);
    const line = source.slice(start, nl < 0 ? undefined : nl + 1);
    if (NON_PARAGRAPH_BLOCK_SYNTAXES.some((regex) => regex.test(line))) break;
    match += line;
    if (nl < 0 || !line.trim()) break;
    start = nl + 1;
  }

  const captured = trimEnd(match);
  // parseCaptureInline expects the inner content to be at index 2
  // because index 1 is the delimiter for text formatting syntaxes
  return captured ? ([match, undefined, captured] as RegExpMatchArray) : null;
}

function generateListRule(
  h: any,
  o: boolean
): MarkdownToJSX.Rule<
  MarkdownToJSX.OrderedListNode | MarkdownToJSX.UnorderedListNode
> {
  const LIST_R = o ? ORDERED_LIST_R : UNORDERED_LIST_R;
  const LIST_ITEM_R = o ? ORDERED_LIST_ITEM_R : UNORDERED_LIST_ITEM_R;
  const LIST_ITEM_PREFIX_R = o
    ? ORDERED_LIST_ITEM_PREFIX_R
    : UNORDERED_LIST_ITEM_PREFIX_R;

  return {
    q: (source) => LIST_ITEM_PREFIX_R.test(source),
    m: function (source, state) {
      // We only want to break into a list if we are at the start of a
      // line. This is to avoid parsing "hi * there" with "* there"
      // becoming a part of a list.
      // You might wonder, "but that's inline, so of course it wouldn't
      // start a list?". You would be correct! Except that some of our
      // lists can be inline, because they might be inside another list,
      // in which case we can parse with inline scope, but need to allow
      // nested lists inside this inline scope.
      const isStartOfLine = LIST_LOOKBEHIND_R.exec(state.p!);
      const isListAllowed = state.l || (!state.n && !state.m);

      return isStartOfLine && isListAllowed
        ? LIST_R.exec(isStartOfLine[1] + source)
        : null;
    },
    o: 1,
    p(capture, parse, state) {
      const start = o ? +capture[2] : undefined;
      const m = capture[0]
        // recognize the end of a paragraph block inside a list item:
        // two or more newlines at end end of the item
        .replace(BLOCK_END_R, '\n')
        .match(LIST_ITEM_R)!;

      let lastItemWasAParagraph = false;

      const itemContent = m.map(function (item, i) {
        // We need to see how far indented the item is:
        const space = LIST_ITEM_PREFIX_R.exec(item)![0].length;

        // And then we construct a regex to "unindent" the subsequent
        // lines of the m by that amount:
        const spaceRegex = new RegExp('^ {1,' + space + '}', 'gm');

        // Before processing the item, we need a couple things
        const content = item
          // remove indents on trailing lines:
          .replace(spaceRegex, '')
          // remove the bullet:
          .replace(LIST_ITEM_PREFIX_R, '');

        // Handling "loose" lists, like:
        //
        //  * this is wrapped in a paragraph
        //
        //  * as is this
        //
        //  * as is this
        const isLastItem = i === m.length - 1;
        const thisItemIsAParagraph =
          content.includes('\n\n') || (isLastItem && lastItemWasAParagraph);
        lastItemWasAParagraph = thisItemIsAParagraph;

        const oldStateInline = state.n;
        const oldStateList = state.l;
        state.l = true;
        state.n = !thisItemIsAParagraph;

        const result = parse(
          trimEnd(content) + (thisItemIsAParagraph ? '\n\n' : ''),
          state
        );

        state.n = oldStateInline;
        state.l = oldStateList;

        return result;
      });

      return { m: itemContent, o, start };
    },
    r(node, output, state) {
      return h(
        node.o ? 'ol' : 'ul',
        { key: state!.k, start: node.start },
        node.m.map((item, i) => h('li', { key: i }, output(item, state)))
      );
    },
  };
}

const LINK_INSIDE = '(?:\\[(?:[^[\\]]|\\[[^[\\]]*\\])*\\]|[^[\\]])*';
const LINK_HREF_AND_TITLE =
  '\\s*<?((?:\\([^)]*\\)|[^\\s\\\\]|\\\\.)*?)>?(?:\\s+[\'"]([\\s\\S]*?)[\'"])?\\s*';
const LINK_R = new RegExp(
  '^\\[(' + LINK_INSIDE + ')\\]\\(' + LINK_HREF_AND_TITLE + '\\)'
);
const IMAGE_R = /^!\[(.*?)\]\( *((?:\([^)]*\)|[^() ])*) *"?([^)"]*)?"?\)/;

function trimEnd(str: string) {
  let end = str.length;
  while (end > 0 && str[end - 1] <= ' ') end--;
  return str.slice(0, end);
}

function qualifies(
  source: string,
  state: MarkdownToJSX.State,
  qualify: MarkdownToJSX.Rule<any>['q']
) {
  if (typeof qualify === 'function') return qualify(source, state);
  for (let i = 0; i < qualify!.length; i++) {
    if (source.startsWith(qualify![i])) return true;
  }
  return false;
}

/** Remove symmetrical leading and trailing quotes */
function unquote(str: string) {
  const first = str[0];
  return (first === '"' || first === "'") &&
    str.length > 1 &&
    str.endsWith(first)
    ? str.slice(1, -1)
    : str;
}

// based on https://stackoverflow.com/a/18123682/1141611
// not complete, but probably good enough
const SLUGIFY_R = /[àáâãäåæçðèéêëìíîïñòóôõøœùúûüýÿ]/gi;
const SLUGIFY_REPLACEMENTS = 'aaaaaaacdeeeeiiiinoooooouuuuyy';

export function slugify(str: string) {
  return str
    .replace(
      SLUGIFY_R,
      (char) =>
        SLUGIFY_REPLACEMENTS[
          SLUGIFY_R.source.slice(1, -1).indexOf(char.toLowerCase())
        ]
    )
    .replace(/[^a-z0-9- ]/gi, '')
    .replace(/ /g, '-')
    .toLowerCase();
}

function parseTableAlignCapture(alignCapture: string) {
  const align = /^ *(:)?-+(:)? *$/.exec(alignCapture);
  return align
    ? align[1]
      ? align[2]
        ? 'center'
        : 'left'
      : align[2]
        ? 'right'
        : null
    : null;
}

function parseTableRow(
  source: string,
  parse: MarkdownToJSX.NestedParser,
  state: MarkdownToJSX.State,
  tableOutput: boolean
): MarkdownToJSX.ParserResult[][] {
  const prevInTable = state.t;
  state.t = true;

  const cells: MarkdownToJSX.ParserResult[][] = [[]];
  let acc = '';
  const flush = () => {
    if (acc) {
      cells[cells.length - 1].push(...parse(acc, state));
      acc = '';
    }
  };

  const fragments = source
    .trim()
    // isolate situations where a pipe should be ignored (inline code, escaped, etc)
    .split(/(`[^`]*`|\\\||\|)/)
    .filter(Boolean);

  fragments.forEach((fragment, i, arr) => {
    if (fragment === '|') {
      flush();
      if (tableOutput) {
        if (i && i < arr.length - 1) cells.push([]);
        return;
      }
      acc = '|';
    } else {
      acc += fragment;
    }
  });

  flush();
  state.t = prevInTable;
  return cells;
}

function parseTable(
  capture: RegExpMatchArray,
  parse: MarkdownToJSX.NestedParser,
  state: MarkdownToJSX.State
) {
  /**
   * The table syntax makes some other parsing angry so as a bit of a hack even if alignment and/or cell rows are missing,
   * we'll still run a detected first row through the parser and then just emit a paragraph.
   */
  state.n = true;
  const align = capture[2]
    ? capture[2]
        .replace(TABLE_TRIM_PIPES, '')
        .split('|')
        .map(parseTableAlignCapture)
    : [];
  const cells = capture[3]
    ? capture[3]
        .trim()
        .split('\n')
        .map((row) => parseTableRow(row, parse, state, true))
    : [];
  const header = parseTableRow(capture[1], parse, state, !!cells.length);
  state.n = false;

  return cells.length
    ? { align, cells, header, y: RuleType.table }
    : { c: header, y: RuleType.paragraph };
}

/** TODO: remove for react 16 */
function normalizeAttributeKey(key: any) {
  return key.includes('-') && !HTML_CUSTOM_ATTR_R.test(key)
    ? key.replace(CAPTURE_LETTER_AFTER_HYPHEN, (_: any, letter: any) =>
        letter.toUpperCase()
      )
    : key;
}

const STYLE_TOKEN_R =
  /url\([^)]*\)?|"(?:url\([^)]*\)?|[^"])*"?|'(?:url\([^)]*\)?|[^'])*'?|;|[^;"']/g;

function attributeValueToJSXPropValue(key: string, value: string): any {
  if (key === 'style') {
    const styles: Record<string, any> = {};
    const addStyle = (declaration: string) => {
      declaration = declaration.trim();
      const colonIndex = declaration.indexOf(':');
      if (colonIndex > 0) {
        const name = declaration.slice(0, colonIndex).trim();
        styles[name.replace(/(-[a-z])/g, (s) => s[1].toUpperCase())] =
          sanitizer(declaration.slice(colonIndex + 1).trim());
      }
    };

    let acc = '';
    (value.match(STYLE_TOKEN_R) || []).forEach((token) => {
      if (token === ';') {
        addStyle(acc);
        acc = '';
      } else {
        acc += token;
      }
    });
    addStyle(acc);

    return styles;
  } else if (ATTRIBUTES_TO_SANITIZE.includes(key)) {
    return sanitizer(unescape(value));
  } else if (INTERPOLATION_R.test(value)) {
    // return as a string and let the consumer decide what to do with it
    value = unescape(value.slice(1, value.length - 1));
  }

  return value === 'true' ? true : value === 'false' ? false : value;
}

function normalizeWhitespace(source: string): string {
  return source
    .replace(/\r\n?|\f/g, (char) => (char === '\f' ? '' : '\n'))
    .replace(/\t/g, '    ');
}

/**
 * Creates a parser for a given set of rules, with the precedence
 * specified as a list of rules.
 *
 * @rules: an object containing
 * rule type -> {match, order, parse} objects
 * (lower order is higher precedence)
 * (Note: `order` is added to defaultRules after creation so that
 *  the `order` of defaultRules in the source matches the `order`
 *  of defaultRules in terms of `order` fields.)
 *
 * @returns The resulting parse function, with the following parameters:
 *   @source: the input source string to be parsed
 *   @state: an optional object to be threaded through parse
 *     calls. Allows clients to add stateful operations to
 *     parsing, such as keeping track of how many levels deep
 *     some nesting is. For an example use-case, see passage-ref
 *     parsing in src/widgets/passage/passage-markdown.jsx
 */
function parserFor(
  rules: MarkdownToJSX.Rules
): (
  source: string,
  state: MarkdownToJSX.State
) => ReturnType<MarkdownToJSX.NestedParser> {
  const ruleList = Object.keys(rules);

  if (process.env.NODE_ENV !== 'production') {
    ruleList.forEach(function (type) {
      const order = (rules as any)[type].o;
      if (typeof order !== 'number' || !isFinite(order)) {
        // eslint-disable-next-line no-console
        console.warn(
          'markdown-to-jsx: Invalid order for rule `' + type + '`: ' + order
        );
      }
    });
  }

  // Sorts rules in order of increasing order, then
  // ascending rule name in case of ties.
  ruleList.sort(
    (a, b) => (rules as any)[a].o - (rules as any)[b].o || (a < b ? -1 : 1)
  );

  function nestedParse(
    source: string,
    state: MarkdownToJSX.State
  ): MarkdownToJSX.ParserResult[] {
    const result = [];
    state.p = state.p || '';

    if (source.trim()) {
      while (source) {
        let i = 0;
        while (i < ruleList.length) {
          const ruleType = ruleList[i];
          const rule = (rules as any)[ruleType];

          if (rule.q && !qualifies(source, state, rule.q)) {
            i++;
            continue;
          }

          const capture = rule.m(source, state);
          if (capture && capture[0]) {
            source = source.slice(capture[0].length);

            const parsed = rule.p(capture, nestedParse, state);

            state.p += capture[0];

            if (!parsed.y) parsed.y = ruleType as unknown as RuleType;
            result.push(parsed);
            break;
          }
          i++;
        }
      }
    }

    // reset on exit
    state.p = '';

    return result;
  }

  return function (source, state) {
    return nestedParse(normalizeWhitespace(source), state);
  };
}

// Creates a match function for an inline scoped or simple element from a regex
function inlineRegex(regex: RegExp) {
  return function match(source: string, state: MarkdownToJSX.State) {
    return state.n ? regex.exec(source) : null;
  };
}

// basically any inline element except links
function simpleInlineRegex(regex: RegExp) {
  return function match(source: string, state: MarkdownToJSX.State) {
    return state.n || state.m ? regex.exec(source) : null;
  };
}

// Creates a match function for a block scoped element from a regex
function blockRegex(regex: RegExp) {
  return function match(source: string, state: MarkdownToJSX.State) {
    return state.n || state.m ? null : regex.exec(source);
  };
}

// Creates a match function from a regex, ignoring block/inline scope
function anyScopeRegex(regex: RegExp) {
  return function match(source: string /*, state*/) {
    return regex.exec(source);
  };
}

const SANITIZE_R = /(javascript|vbscript|data(?!:image)):/i;

export function sanitizer(input: string): string | null {
  try {
    const decoded = decodeURIComponent(input).replace(/[^A-Za-z0-9/:]/g, '');

    if (SANITIZE_R.test(decoded)) {
      if (process.env.NODE_ENV !== 'production') {
        // eslint-disable-next-line no-console
        console.warn(
          'Input contains an unsafe JavaScript/VBScript/data expression, it will not be rendered.',
          decoded
        );
      }

      return null;
    }
  } catch (e) {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.warn(
        'Input could not be decoded due to malformed syntax or characters, it will not be rendered.',
        input
      );
    }

    // decodeURIComponent sometimes throws a URIError
    // See `decodeURIComponent('a%AFc');`
    // http://stackoverflow.com/questions/9064536/javascript-decodeuricomponent-malformed-uri-exception
    return null;
  }

  return input;
}

function unescape(rawString: string): string {
  return rawString ? rawString.replace(UNESCAPE_R, '$1') : rawString;
}

/**
 * Parses in an inline scope, optionally allowing links (`inline`).
 */
function parseScoped(
  parse: MarkdownToJSX.NestedParser,
  c: string,
  state: MarkdownToJSX.State,
  inline: boolean
): MarkdownToJSX.ParserResult[] {
  const wasInline = state.n || false;
  const wasSimple = state.m || false;
  state.n = inline;
  state.m = true;
  const result = parse(c, state);
  state.n = wasInline;
  state.m = wasSimple;
  return result;
}

const parseCaptureInline: MarkdownToJSX.Parser<{
  c: MarkdownToJSX.ParserResult[];
}> = (capture, parse, state: MarkdownToJSX.State) => {
  return {
    c: parseScoped(parse, capture[2], state, true),
  };
};

function captureNothing() {
  return {};
}

function renderNothing() {
  return null;
}

function createRenderer(rules: MarkdownToJSX.Rules) {
  return function patchedRender(
    ast: MarkdownToJSX.ParserResult | MarkdownToJSX.ParserResult[],
    state: MarkdownToJSX.State = {}
  ): ComponentChildren[] | ComponentChildren {
    if (!Array.isArray(ast)) {
      return (rules[ast.y].r as MarkdownToJSX.Rule['r'])!(
        ast,
        patchedRender,
        state
      );
    }

    const oldKey = state.k;
    const result = [];

    // map nestedOutput over the ast, except group any text
    // nodes together into a single string output.
    let lastWasString = false;

    for (let i = 0; i < ast.length; i++) {
      state.k = i;

      const nodeOut = patchedRender(ast[i], state);
      const _isString = typeof nodeOut === 'string';

      if (_isString && lastWasString) {
        result[result.length - 1] += nodeOut;
      } else if (nodeOut !== null) {
        result.push(nodeOut);
      }

      lastWasString = _isString;
    }

    state.k = oldKey;

    return result;
  };
}

export function compiler(
  markdown: string = '',
  options: MarkdownToJSX.Options = {}
): JSX.Element | ComponentChildren[] {
  const createElement = options.createElement;
  if (!createElement) {
    throw new Error('markdown-to-jsx: the `createElement` option is required');
  }

  // JSX custom pragma
  // eslint-disable-next-line no-unused-vars
  function h(
    // locally we always will render a known string tag
    tag: MarkdownToJSX.HTMLTags,
    props:
      | (Parameters<MarkdownToJSX.CreateElement>[1] & {
          className?: string;
          id?: string;
        })
      | null,
    ...c: any[]
  ) {
    return createElement!(
      tag,
      {
        ...props,
        className: (props && props.className) || undefined,
      },
      ...c
    );
  }

  function renderChildren(tag: string) {
    return (node: any, output: any, state: any) =>
      h(tag, { key: state!.k }, output(node.c, state));
  }

  function renderVoid(tag: string) {
    return (_: any, __: any, state: any) => h(tag, { key: state!.k });
  }

  function parseChildren(
    capture: RegExpMatchArray,
    parse: MarkdownToJSX.NestedParser,
    state: MarkdownToJSX.State
  ) {
    return { c: parse(capture[2], state) };
  }

  function compile(input: string): JSX.Element | ComponentChildren[] {
    input = input.replace(FRONT_MATTER_R, '');

    /**
     * should not contain any block-level markdown like newlines, lists, headings,
     * thematic breaks, blockquotes, tables, etc
     */
    const inline =
      !!options.forceInline || !SHOULD_RENDER_AS_BLOCK_R.test(input);

    const arr = emitter(
      parser(
        inline
          ? input
          : `${trimEnd(input).replace(TRIM_STARTING_NEWLINES, '')}\n\n`,
        { n: inline }
      )
    ) as ComponentChildren[];

    while (
      typeof arr[arr.length - 1] === 'string' &&
      !(arr[arr.length - 1] as string).trim()
    ) {
      arr.pop();
    }

    if (arr.length === 1) {
      const jsx = arr[0];
      // TODO: remove this for React 16
      return typeof jsx === 'string' ? (
        <span key="outer">{jsx}</span>
      ) : (
        (jsx as JSX.Element | ComponentChildren[])
      );
    }

    return createElement!(
      inline ? 'span' : 'div',
      { key: 'outer' },
      arr.length ? arr : null
    ) as JSX.Element;
  }

  function attrStringToMap(str: string): Record<string, any> | null {
    const attributes = str && str.match(ATTR_EXTRACTOR_R);
    if (!attributes) return null;

    const map: Record<string, any> = {};
    for (let i = 0; i < attributes.length; i++) {
      const raw = attributes[i];
      const delimiterIdx = raw.indexOf('=');

      if (delimiterIdx === -1) {
        if (raw !== 'style') {
          map[(ATTRIBUTE_TO_JSX_PROP_MAP as any)[raw] || raw] = true;
        }
        continue;
      }

      const key = normalizeAttributeKey(raw.slice(0, delimiterIdx)).trim();
      const value = unquote(raw.slice(delimiterIdx + 1).trim());
      const mappedKey = (ATTRIBUTE_TO_JSX_PROP_MAP as any)[key] || key;

      // bail out, not supported
      if (mappedKey === 'ref') continue;

      const normalizedValue = (map[mappedKey] = attributeValueToJSXPropValue(
        key,
        value
      ));

      if (
        typeof normalizedValue === 'string' &&
        (HTML_BLOCK_ELEMENT_R.test(normalizedValue) ||
          HTML_SELF_CLOSING_ELEMENT_R.test(normalizedValue))
      ) {
        map[mappedKey] = compile(normalizedValue.trim());
      }
    }
    return map;
  }

  const footnotes: { footnote: string; identifier: string }[] = [];
  const refs: { [key: string]: { t: string; l: string } } = {};

  /**
   * each rule's react() output function goes through our custom
   * h() JSX pragma; this allows the override functionality to be
   * automatically applied
   */
  // @ts-ignore
  const rules: MarkdownToJSX.Rules = {
    [RuleType.blockQuote]: {
      q: ['>'],
      m: blockRegex(BLOCKQUOTE_R),
      o: 1,
      p(capture, parse, state) {
        const [, alert, content] = BLOCKQUOTE_ALERT_R.exec(
          capture[0].replace(BLOCKQUOTE_TRIM_LEFT_MULTILINE_R, '')
        )!;

        return { alert, c: parse(content, state) };
      },
      r(node, output, state) {
        return h(
          'blockquote',
          {
            key: state!.k,
            ...(node.alert && {
              className: 'markdown-alert-' + slugify(node.alert.toLowerCase()),
            }),
          },
          output(node.c, state)
        );
      },
    },

    [RuleType.breakLine]: {
      q: ['  '],
      m: anyScopeRegex(BREAK_LINE_R),
      o: 1,
      p: captureNothing,
      r: renderVoid('br'),
    },

    [RuleType.breakThematic]: {
      q: ['--', '__', '**', '- ', '* ', '_ '],
      m: blockRegex(BREAK_THEMATIC_R),
      o: 1,
      p: captureNothing,
      r: renderVoid('hr'),
    },

    [RuleType.codeBlock]: {
      q: ['    '],
      m: blockRegex(CODE_BLOCK_R),
      o: 0,
      p(capture /*, parse, state*/) {
        return {
          x: unescape(trimEnd(capture[0].replace(/^ {4}/gm, ''))),
        };
      },

      r(node, _output, state) {
        return (
          <pre key={state!.k}>
            <code {...node.v} className={node.g ? `lang-${node.g}` : ''}>
              {node.x}
            </code>
          </pre>
        );
      },
    } as MarkdownToJSX.Rule<{
      v?: ReturnType<typeof attrStringToMap>;
      g?: string;
      x: string;
    }>,

    [RuleType.codeFenced]: {
      q: ['```', '~~~'],
      m: blockRegex(CODE_BLOCK_FENCED_R),
      o: 0,
      p(capture /*, parse, state*/) {
        return {
          // if capture[3] it's additional metadata
          v: attrStringToMap(capture[3]),
          g: capture[2],
          x: capture[4],
          y: RuleType.codeBlock,
        };
      },
    },

    [RuleType.codeInline]: {
      q: ['`'],
      m: simpleInlineRegex(CODE_INLINE_R),
      o: 3,
      p(capture /*, parse, state*/) {
        return {
          x: unescape(capture[2]),
        };
      },
      r(node, _output, state) {
        return h('code', { key: state!.k }, node.x);
      },
    },

    /**
     * footnotes are emitted at the end of compilation in a special <footer> block
     */
    [RuleType.footnote]: {
      q: ['[^'],
      m: blockRegex(FOOTNOTE_R),
      o: 0,
      p(capture /*, parse, state*/) {
        footnotes.push({
          footnote: capture[2],
          identifier: capture[1],
        });

        return {};
      },
      r: renderNothing,
    },

    [RuleType.footnoteReference]: {
      q: ['[^'],
      m: inlineRegex(FOOTNOTE_REFERENCE_R),
      o: 1,
      p(capture /*, parse*/) {
        return {
          t: `#${slugify(capture[1])}`,
          x: capture[1],
        };
      },
      r(node, _output, state) {
        return (
          <a key={state!.k} href={sanitizer(node.t) as string}>
            <sup key={state!.k}>{node.x}</sup>
          </a>
        );
      },
    } as MarkdownToJSX.Rule<{ t: string; x: string }>,

    [RuleType.gfmTask]: {
      q: ['[ ]', '[x]'],
      m: inlineRegex(GFM_TASK_R),
      o: 1,
      p(capture /*, parse, state*/) {
        return {
          d: capture[1].toLowerCase() === 'x',
        };
      },
      r(node, _output, state) {
        return (
          <input checked={node.d} key={state!.k} readOnly type="checkbox" />
        );
      },
    } as MarkdownToJSX.Rule<{ d: boolean }>,

    [RuleType.heading]: {
      q: ['#'],
      m: blockRegex(HEADING_R),
      o: 1,
      p(capture, parse, state) {
        return {
          c: parseScoped(parse, capture[2], state, true),
          i: slugify(capture[2]),
          v: capture[1].length as MarkdownToJSX.HeadingNode['v'],
        };
      },
      r(node, output, state) {
        return h(
          `h${node.v}`,
          { id: node.i, key: state!.k },
          output(node.c, state)
        );
      },
    },

    [RuleType.headingSetext]: {
      q: (source) => {
        const nlIndex = source.indexOf('\n');
        return (
          nlIndex > 0 &&
          (source[nlIndex + 1] === '=' || source[nlIndex + 1] === '-')
        );
      },
      m: blockRegex(HEADING_SETEXT_R),
      o: 0,
      p(capture, parse, state) {
        return {
          c: parseScoped(parse, capture[1], state, true),
          v: capture[2] === '=' ? 1 : 2,
          y: RuleType.heading,
        };
      },
    },

    [RuleType.htmlComment]: {
      q: ['<!--'],
      m: anyScopeRegex(HTML_COMMENT_R),
      o: 1,
      p() {
        return {};
      },
      r: renderNothing,
    },

    [RuleType.image]: {
      q: ['!['],
      m: simpleInlineRegex(IMAGE_R),
      o: 1,
      p(capture /*, parse, state*/) {
        return {
          a: unescape(capture[1]),
          t: unescape(capture[2]),
          l: unescape(capture[3]),
        };
      },
      r(node, _output, state) {
        return (
          <img
            key={state!.k}
            alt={node.a || undefined}
            title={node.l || undefined}
            src={sanitizer(node.t) as string}
          />
        );
      },
    } as MarkdownToJSX.Rule<{
      a?: string;
      t: string;
      l?: string;
    }>,

    [RuleType.link]: {
      q: ['['],
      m: inlineRegex(LINK_R),
      o: 3,
      p(capture, parse, state) {
        return {
          c: parseScoped(parse, capture[1], state, false),
          t: unescape(capture[2]),
          l: unescape(capture[3]),
        };
      },
      r(node, output, state) {
        return (
          <a key={state!.k} href={sanitizer(node.t) as string} title={node.l}>
            {output(node.c, state)}
          </a>
        );
      },
    },

    // https://daringfireball.net/projects/markdown/syntax#autolink
    [RuleType.linkAngleBraceStyleDetector]: {
      q: ['<'],
      m: inlineRegex(LINK_AUTOLINK_R),
      o: 0,
      p(capture /*, parse, state*/) {
        const raw = capture[1];
        const isEmail =
          raw.includes('@') &&
          // emails don't have protocols in them
          !raw.includes('//');
        const target = isEmail ? raw.replace('mailto:', '') : raw;

        return {
          c: [{ x: target, y: RuleType.text }],
          t: isEmail ? 'mailto:' + target : target,
          y: RuleType.link,
        };
      },
    },

    [RuleType.linkBareUrlDetector]: {
      q: (source) => source.startsWith('http'),
      m: inlineRegex(LINK_AUTOLINK_BARE_URL_R),
      o: 0,
      p(capture /*, parse, state*/) {
        const target = capture[1];
        return {
          c: [{ x: target, y: RuleType.text }],
          t: target,
          y: RuleType.link,
        };
      },
    },

    [RuleType.orderedList]: generateListRule(
      h,
      true
    ) as MarkdownToJSX.Rule<MarkdownToJSX.OrderedListNode>,

    [RuleType.unorderedList]: generateListRule(
      h,
      false
    ) as MarkdownToJSX.Rule<MarkdownToJSX.UnorderedListNode>,

    [RuleType.newlineCoalescer]: {
      q: ['\n'],
      m: blockRegex(CONSECUTIVE_NEWLINE_R),
      o: 3,
      p: captureNothing,
      r(/*node, output, state*/) {
        return '\n';
      },
    },

    [RuleType.paragraph]: {
      m: matchParagraph,
      o: 3,
      p: parseCaptureInline,
      r: renderChildren('p'),
    } as MarkdownToJSX.Rule<ReturnType<typeof parseCaptureInline>>,

    [RuleType.ref]: {
      q: ['['],
      m: inlineRegex(REFERENCE_IMAGE_OR_LINK),
      o: 0,
      p(capture /*, parse*/) {
        refs[capture[1]] = {
          t: capture[2],
          l: capture[4],
        };

        return {};
      },
      r: renderNothing,
    },

    [RuleType.refImage]: {
      q: ['!['],
      m: simpleInlineRegex(REFERENCE_IMAGE_R),
      o: 0,
      p(capture) {
        return {
          a: capture[1] ? unescape(capture[1]) : undefined,
          f: capture[2],
        };
      },
      r(node, _output, state) {
        const ref = refs[node.f];
        return ref ? (
          <img
            key={state!.k}
            alt={node.a}
            src={sanitizer(ref.t) as string}
            title={ref.l}
          />
        ) : null;
      },
    } as MarkdownToJSX.Rule<{ a?: string; f: string }>,

    [RuleType.refLink]: {
      q: (source) => source[0] === '[' && !source.includes(']('),
      m: inlineRegex(REFERENCE_LINK_R),
      o: 0,
      p(capture, parse, state) {
        return {
          c: parse(capture[1], state),
          b: capture[0],
          f: capture[2],
        };
      },
      r(node, output, state) {
        const ref = refs[node.f];
        return ref ? (
          <a key={state!.k} href={sanitizer(ref.t) as string} title={ref.l}>
            {output(node.c, state)}
          </a>
        ) : (
          <span key={state!.k}>{node.b}</span>
        );
      },
    },

    [RuleType.table]: {
      q: ['|'],
      m: blockRegex(NP_TABLE_R),
      o: 1,
      p: parseTable,
      r(node, output, state) {
        const table = node as MarkdownToJSX.TableNode;
        const cell = (tag: string, content: any, index: number) =>
          h(
            tag,
            {
              key: index,
              style:
                table.align[index] == null
                  ? {}
                  : { textAlign: table.align[index] },
            },
            output(content, state)
          );

        return h(
          'table',
          { key: state!.k },
          h(
            'thead',
            null,
            h(
              'tr',
              null,
              table.header.map((content, i) => cell('th', content, i))
            )
          ),
          h(
            'tbody',
            null,
            table.cells.map((row, i) =>
              h(
                'tr',
                { key: i },
                row.map((content, c) => cell('td', content, c))
              )
            )
          )
        );
      },
    },

    [RuleType.text]: {
      // Here we look for anything followed by non-symbols,
      // double newlines, or double-space-newlines
      // We break on any symbol characters so that this grammar
      // is easy to extend without needing to modify this regex
      m: (source) =>
        (source[0] === ':' && SHORTCODE_R.exec(source)) ||
        TEXT_PLAIN_R.exec(source),
      o: 4,
      p(capture) {
        const text = capture[0];
        return {
          x: text.includes('&')
            ? text.replace(
                HTML_CHAR_CODE_R,
                (full, inner) => (namedCodesToUnicode as any)[inner] || full
              )
            : text,
        };
      },
      r(node) {
        return node.x;
      },
    },

    [RuleType.textBolded]: {
      q: ['**', '__'],
      m: simpleInlineRegex(TEXT_BOLD_R),
      o: 2,
      p: parseChildren,
      r: renderChildren('strong'),
    },

    [RuleType.textEmphasized]: {
      q: (source) => {
        const char = source[0];
        return (char === '*' || char === '_') && source[1] !== char;
      },
      m: simpleInlineRegex(TEXT_EMPHASIZED_R),
      o: 3,
      p: parseChildren,
      r: renderChildren('em'),
    },

    [RuleType.textEscaped]: {
      q: ['\\'],
      // We don't allow escaping numbers, letters, or spaces here so that
      // backslashes used in plain text still get rendered. But allowing
      // escaping anything else provides a very flexible escape mechanism,
      // regardless of how this grammar is extended.
      m: simpleInlineRegex(TEXT_ESCAPED_R),
      o: 1,
      p(capture /*, parse, state*/) {
        return {
          x: capture[1],
          y: RuleType.text,
        };
      },
    },

    [RuleType.textMarked]: {
      q: ['=='],
      m: simpleInlineRegex(TEXT_MARKED_R),
      o: 3,
      p: parseCaptureInline,
      r: renderChildren('mark'),
    },

    [RuleType.textStrikethroughed]: {
      q: ['~~'],
      m: simpleInlineRegex(TEXT_STRIKETHROUGHED_R),
      o: 3,
      p: parseCaptureInline,
      r: renderChildren('del'),
    },

    [RuleType.unfinished]: {
      q: ['[', '![', '*', '_', '~', '`'],
      m: inlineRegex(UNFINISHED_R),
      o: 3,
      p(capture, parse, state) {
        if (capture[2] === undefined) {
          // A marker right after a word may be closing a span, like in `5*`.
          return {
            c: /(^|\s)$/.test(state.p!)
              ? []
              : [{ y: RuleType.text, x: capture[0] }],
          };
        }
        // An image with a partial URL would request it, so it's left out.
        return {
          c: capture[1] ? [] : parseScoped(parse, capture[2], state, false),
        };
      },
      r(node, output, state) {
        return output(node.c, state);
      },
    },
  };

  const parser = parserFor(rules);
  const emitter = createRenderer(rules);

  const jsx = compile(markdown);

  if (footnotes.length) {
    return (
      <div>
        {jsx}
        <footer key="footer">
          {footnotes.map(function createFootnote(def) {
            return (
              <div id={slugify(def.identifier)} key={def.identifier}>
                {def.identifier}
                {emitter(parser(def.footnote, { n: true }))}
              </div>
            );
          })}
        </footer>
      </div>
    );
  }

  return jsx;
}

// eslint-disable-next-line typescript/no-namespace
export namespace MarkdownToJSX {
  /**
   * RequireAtLeastOne<{ ... }> <- only requires at least one key
   */
  type RequireAtLeastOne<T, TKeys extends keyof T = keyof T> = Pick<
    T,
    Exclude<keyof T, TKeys>
  > &
    {
      [K in TKeys]-?: Required<Pick<T, K>> &
        Partial<Pick<T, Exclude<TKeys, K>>>;
    }[TKeys];

  export type CreateElement = Pragma;

  export type HTMLTags = string;

  export type State = {
    /** true if parsing in an inline context (subset of rules around formatting and links) */
    n?: boolean;
    /** true if in a table */
    t?: boolean;
    /** use this for the `key` prop */
    k?: string | number;
    /** true if in a list */
    l?: boolean;
    /** used for lookbacks */
    p?: string;
    /** true if parsing in inline context w/o links */
    m?: boolean;
  };

  export interface BlockQuoteNode {
    alert?: string;
    c: MarkdownToJSX.ParserResult[];
    y: typeof RuleType.blockQuote;
  }

  export interface BreakLineNode {
    y: typeof RuleType.breakLine;
  }

  export interface BreakThematicNode {
    y: typeof RuleType.breakThematic;
  }

  export interface CodeBlockNode {
    y: typeof RuleType.codeBlock;
    v?: Record<string, any> | null;
    g?: string;
    x: string;
  }

  export interface CodeFencedNode {
    y: typeof RuleType.codeFenced;
  }

  export interface CodeInlineNode {
    y: typeof RuleType.codeInline;
    x: string;
  }

  export interface FootnoteNode {
    y: typeof RuleType.footnote;
  }

  export interface FootnoteReferenceNode {
    y: typeof RuleType.footnoteReference;
    t: string;
    x: string;
  }

  export interface GFMTaskNode {
    y: typeof RuleType.gfmTask;
    d: boolean;
  }

  export interface HeadingNode {
    y: typeof RuleType.heading;
    c: MarkdownToJSX.ParserResult[];
    i: string;
    v: 1 | 2 | 3 | 4 | 5 | 6;
  }

  export interface HeadingSetextNode {
    y: typeof RuleType.headingSetext;
  }

  export interface HTMLCommentNode {
    y: typeof RuleType.htmlComment;
  }

  export interface ImageNode {
    y: typeof RuleType.image;
    a?: string;
    t: string;
    l?: string;
  }

  export interface LinkNode {
    y: typeof RuleType.link;
    c: MarkdownToJSX.ParserResult[];
    t: string;
    l?: string;
  }

  export interface LinkAngleBraceNode {
    y: typeof RuleType.linkAngleBraceStyleDetector;
  }

  export interface LinkBareURLNode {
    y: typeof RuleType.linkBareUrlDetector;
  }

  export interface LinkMailtoNode {
    // eslint-disable-next-line typescript/no-deprecated
    y: typeof RuleType.linkMailtoDetector;
  }

  export interface OrderedListNode {
    y: typeof RuleType.orderedList;
    m: MarkdownToJSX.ParserResult[][];
    o: true;
    start?: number;
  }

  export interface UnorderedListNode {
    y: typeof RuleType.unorderedList;
    m: MarkdownToJSX.ParserResult[][];
    o: false;
    start?: number;
  }

  export interface NewlineNode {
    y: typeof RuleType.newlineCoalescer;
  }

  export interface ParagraphNode {
    y: typeof RuleType.paragraph;
    c: MarkdownToJSX.ParserResult[];
  }

  export interface ReferenceNode {
    y: typeof RuleType.ref;
  }

  export interface ReferenceImageNode {
    y: typeof RuleType.refImage;
    a?: string;
    f: string;
  }

  export interface ReferenceLinkNode {
    y: typeof RuleType.refLink;
    c: MarkdownToJSX.ParserResult[];
    b: string;
    f: string;
  }

  export interface TableNode {
    y: typeof RuleType.table;
    /**
     * alignment for each table column
     */
    align: ('left' | 'right' | 'center')[];
    cells: MarkdownToJSX.ParserResult[][][];
    header: MarkdownToJSX.ParserResult[][];
  }

  export interface TableSeparatorNode {
    y: typeof RuleType.tableSeparator;
  }

  export interface TextNode {
    y: typeof RuleType.text;
    x: string;
  }

  export interface BoldTextNode {
    y: typeof RuleType.textBolded;
    c: MarkdownToJSX.ParserResult[];
  }

  export interface ItalicTextNode {
    y: typeof RuleType.textEmphasized;
    c: MarkdownToJSX.ParserResult[];
  }

  export interface EscapedTextNode {
    y: typeof RuleType.textEscaped;
  }

  export interface MarkedTextNode {
    y: typeof RuleType.textMarked;
    c: MarkdownToJSX.ParserResult[];
  }

  export interface StrikethroughTextNode {
    y: typeof RuleType.textStrikethroughed;
    c: MarkdownToJSX.ParserResult[];
  }

  export interface UnfinishedNode {
    y: typeof RuleType.unfinished;
    c: MarkdownToJSX.ParserResult[];
  }

  export type ParserResult =
    | BlockQuoteNode
    | BreakLineNode
    | BreakThematicNode
    | CodeBlockNode
    | CodeFencedNode
    | CodeInlineNode
    | FootnoteNode
    | FootnoteReferenceNode
    | GFMTaskNode
    | HeadingNode
    | HeadingSetextNode
    | HTMLCommentNode
    | ImageNode
    | LinkNode
    | LinkAngleBraceNode
    | LinkBareURLNode
    | LinkMailtoNode
    | OrderedListNode
    | UnorderedListNode
    | NewlineNode
    | ParagraphNode
    | ReferenceNode
    | ReferenceImageNode
    | ReferenceLinkNode
    | TableNode
    | TableSeparatorNode
    | TextNode
    | BoldTextNode
    | ItalicTextNode
    | EscapedTextNode
    | MarkedTextNode
    | StrikethroughTextNode
    | UnfinishedNode;

  export type NestedParser = (
    input: string,
    state?: MarkdownToJSX.State
  ) => MarkdownToJSX.ParserResult[];

  export type Parser<TParserOutput> = (
    capture: RegExpMatchArray,
    nestedParse: NestedParser,
    state: MarkdownToJSX.State
  ) => TParserOutput;

  export type RuleOutput = (
    ast: MarkdownToJSX.ParserResult | MarkdownToJSX.ParserResult[],
    state?: MarkdownToJSX.State
  ) => ComponentChildren;

  export type Rule<TParserOutput = MarkdownToJSX.ParserResult> = {
    m: (
      source: string,
      state: MarkdownToJSX.State,
      prevCapturedString?: string
    ) => RegExpMatchArray | null;
    o: Priority;
    p: MarkdownToJSX.Parser<Omit<TParserOutput, 'y'>>;
    /**
     * Optional fast check that can quickly determine if this rule
     * should even be attempted. Should check the start of the source string
     * for quick patterns without expensive regex operations.
     *
     * @param source The input source string (already trimmed of leading whitespace)
     * @param state Current parser state
     * @returns true if the rule should be attempted, false to skip
     */
    q?: string[] | ((source: string, state: MarkdownToJSX.State) => boolean);
    r?: (
      node: TParserOutput,
      /**
       * Continue rendering AST nodes if applicable.
       */
      render: RuleOutput,
      state?: MarkdownToJSX.State
    ) => ComponentChildren;
  };

  export type Rules = {
    [K in ParserResult['y']]: K extends typeof RuleType.table
      ? Rule<Extract<ParserResult, { y: K | typeof RuleType.paragraph }>>
      : Rule<Extract<ParserResult, { y: K }>>;
  };

  export type Override =
    | RequireAtLeastOne<{
        component: ElementType;
        props: Object;
      }>
    | ElementType;

  export type Overrides = {
    [tag in HTMLTags]?: Override;
  } & {
    [customComponent: string]: Override;
  };

  export type Options = Partial<{
    /**
     * Ultimate control over the output of all rendered JSX.
     */
    createElement: (
      tag: Parameters<CreateElement>[0],
      props: Record<string, any>,
      ...c: ComponentChildren[]
    ) => ComponentChildren;

    /**
     * The library automatically generates an anchor tag for bare URLs included in the markdown
     * document, but this behavior can be disabled if desired.
     */
    disableAutoLink: boolean;

    /**
     * Forces the compiler to have space between hash sign and the header text which
     * is explicitly stated in the most of the markdown specs.
     * https://github.github.com/gfm/#atx-heading
     * `The opening sequence of # characters must be followed by a space or by the end of line.`
     */
    enforceAtxHeadings: boolean;

    /**
     * Forces the compiler to always output content with a block-level wrapper
     * (`<p>` or any block-level syntax your markdown already contains.)
     */
    forceBlock: boolean;

    /**
     * Forces the compiler to always output content with an inline wrapper (`<span>`)
     */
    forceInline: boolean;

    /**
     * Forces the compiler to wrap results, even if there is only a single
     * child or no c.
     */
    forceWrapper: boolean;

    /**
     * Supply additional HTML entity: unicode replacement mappings.
     *
     * Pass only the inner part of the entity as the key,
     * e.g. `&le;` -> `{ "le": "\u2264" }`
     *
     * By default
     * the following entities are replaced with their unicode equivalents:
     *
     * ```
     * &amp;
     * &apos;
     * &gt;
     * &lt;
     * &nbsp;
     * &quot;
     * ```
     */
    namedCodesToUnicode: {
      [key: string]: string;
    };

    /**
     * Selectively control the output of particular HTML tags as they would be
     * emitted by the compiler.
     */
    overrides: Overrides;

    /**
     * Allows for full control over rendering of particular rules.
     * For example, to implement a LaTeX renderer such as `react-katex`:
     *
     * ```
     * renderRule(next, node, renderChildren, state) {
     *   if (node.y === RuleType.codeBlock && node.g === 'latex') {
     *     return (
     *       <TeX as="div" key={state.k}>
     *         {String.raw`${node.x}`}
     *       </TeX>
     *     )
     *   }
     *
     *   return next();
     * }
     * ```
     *
     * Thar be dragons obviously, but you can do a lot with this
     * (have fun!) To see how things work internally, check the `render`
     * method in source for a particular rule.
     */
    renderRule: (
      /** Resume normal processing, call this function as a fallback if you are not returning custom JSX. */
      next: () => ComponentChildren,
      /** the current AST node, use `RuleType` against `node.y` for identification */
      node: ParserResult,
      /** use as `renderChildren(node.c)` for block nodes */
      renderChildren: RuleOutput,
      /** contains `key` which should be supplied to the topmost JSX element */
      state: State
    ) => ComponentChildren;

    /**
     * Override the built-in sanitizer function for URLs, etc if desired. The built-in version is available as a library export called `sanitizer`.
     */
    sanitizer: (
      value: string,
      tag: HTMLTags,
      attribute: string
    ) => string | null;

    /**
     * Override normalization of non-URI-safe characters for use in generating
     * HTML IDs for anchor linking purposes.
     */
    slugify: (input: string, defaultFn: (input: string) => string) => string;

    /**
     * Declare the type of the wrapper to be used when there are multiple
     * c to render. Set to `null` to get an array of c back
     * without any wrapper, or use `React.Fragment` to get a React element
     * that won't show up in the DOM.
     */
    wrapper: ElementType | null;
  }>;
}

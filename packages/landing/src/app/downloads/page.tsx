import type { Metadata } from 'next';
import type { FC } from 'react';

import {
  PiAppleLogo,
  PiBrain,
  PiCode,
  PiLinuxLogo,
  PiPuzzlePiece,
  PiTerminal,
  PiWindowsLogo,
} from 'react-icons/pi';

import { SiJetbrains } from 'react-icons/si';
import DownloadsTemplate from '@/components/templates/DownloadsTemplate';
import type { DownloadCell } from '@/components/templates/DownloadsTemplate';

export const metadata: Metadata = {
  title: 'Downloads',
  description:
    'Download the open-md static site generator CLI for macOS, Windows, and Linux.',
  alternates: { canonical: '/downloads/' },
};

const GITHUB = 'https://github.com/hieudoanm/open.md';
const RELEASES = `${GITHUB}/releases/latest/download`;
const RELEASE_PAGE = `${GITHUB}/releases/latest`;
const INSTALL_SH = `curl -fsSL ${GITHUB}/raw/master/scripts/install.sh | sh`;

const CLI: DownloadCell[] = [
  {
    name: 'macOS (Silicon)',
    icon: PiAppleLogo,
    desc: 'Apple Silicon Macs — M1 and later.',
    assets: [
      {
        label: 'Apple Silicon',
        href: `${RELEASES}/cli-open-md-aarch64-apple-darwin`,
      },
    ],
  },
  {
    name: 'macOS (Intel)',
    icon: PiAppleLogo,
    desc: 'Intel-based Macs.',
    assets: [
      { label: 'Intel', href: `${RELEASES}/cli-open-md-x86_64-apple-darwin` },
    ],
  },
  {
    name: 'Linux',
    icon: PiLinuxLogo,
    desc: 'x86_64 GNU/Linux distributions.',
    assets: [
      {
        label: 'x86_64',
        href: `${RELEASES}/cli-open-md-x86_64-unknown-linux-gnu`,
      },
      {
        label: 'ARM64',
        href: `${RELEASES}/cli-open-md-aarch64-unknown-linux-gnu`,
      },
    ],
  },
  {
    name: 'Windows',
    icon: PiWindowsLogo,
    desc: 'Windows 10/11, x86_64.',
    assets: [
      {
        label: '.exe',
        href: `${RELEASES}/cli-open-md-x86_64-pc-windows-msvc.exe`,
      },
      {
        label: 'ARM64 (.exe)',
        href: `${RELEASES}/cli-open-md-aarch64-pc-windows-msvc.exe`,
      },
    ],
  },
];

const EDITOR_EXT: DownloadCell[] = [
  {
    name: 'VS Code',
    icon: PiCode,
    desc: 'Markdown preview, TOC, lint and word count — powered by @open.md/wasm.',
    assets: [
      {
        label: 'VS Code (.vsix)',
        href: `${RELEASES}/extension-vscode-open-md.vsix`,
      },
    ],
  },
  {
    name: 'Zed',
    icon: PiTerminal,
    desc: 'Zed editor extension.',
    assets: [
      {
        label: 'Zed (.tar.gz)',
        href: `${RELEASES}/extension-zed-open-md.tar.gz`,
      },
    ],
  },
  {
    name: 'JetBrains',
    icon: SiJetbrains,
    desc: 'IntelliJ Platform plugin for JetBrains IDEs.',
    assets: [
      {
        // Versioned asset name — bump together with pluginVersion in
        // packages/extensions/editors/jetbrains/gradle.properties.
        label: 'JetBrains (.zip)',
        href: `${RELEASES}/extension-jetbrains-open-md-0.0.1.zip`,
      },
    ],
  },
];

const MODELS: DownloadCell[] = [];

const Downloads: FC = () => (
  <DownloadsTemplate
    title="Download open-md"
    tagline="Static sites from Markdown, in one Rust binary — plus editor extensions."
    releaseUrl={RELEASE_PAGE}
    sections={[
      { icon: PiTerminal, title: 'CLI', cells: CLI, dropdown: true },
      { icon: PiPuzzlePiece, title: 'Editors Extensions', cells: EDITOR_EXT },
      ...(MODELS.length > 0
        ? [{ icon: PiBrain, title: 'Models', cells: MODELS }]
        : []),
    ]}
    panels={[
      {
        icon: PiTerminal,
        title: 'Install from source',
        body: (
          <>
            open-md builds locally with your Rust toolchain — the script clones
            the repository and runs <code>cargo install --path .</code>.
            Requires{' '}
            <a href="https://rustup.rs" className="text-primary">
              rustup
            </a>
            .
          </>
        ),
        command: INSTALL_SH,
      },
    ]}
  />
);

export default Downloads;

/** Credits and open-source notices shown on the Acknowledgements screen. */

export const REPDB_CREDIT = 'Exercise data by RepDB (repdb.co)';
export const REPDB_URL = 'https://repdb.co';

export type Notice = { name: string; license: 'MIT' | 'ISC' | 'SIL OFL 1.1'; copyright: string; url: string };

export const NOTICES: Notice[] = [
  { name: 'React Native', license: 'MIT', copyright: 'Copyright (c) Meta Platforms, Inc. and affiliates.', url: 'https://github.com/facebook/react-native' },
  { name: 'React', license: 'MIT', copyright: 'Copyright (c) Meta Platforms, Inc. and affiliates.', url: 'https://github.com/facebook/react' },
  { name: 'Expo', license: 'MIT', copyright: 'Copyright (c) 2015-present 650 Industries, Inc. (aka Expo)', url: 'https://github.com/expo/expo' },
  { name: 'React Navigation', license: 'MIT', copyright: 'Copyright (c) 2017 React Navigation Contributors', url: 'https://github.com/react-navigation/react-navigation' },
  {
    name: 'react-native-body-highlighter',
    license: 'MIT',
    copyright: 'Copyright (c) 2022 ELABBASSI Hicham',
    url: 'https://github.com/HichamELBSI/react-native-body-highlighter',
  },
  { name: 'react-native-svg', license: 'MIT', copyright: 'Copyright (c) 2015-2016 Horcrux', url: 'https://github.com/software-mansion/react-native-svg' },
  { name: 'react-native-screens', license: 'MIT', copyright: 'Copyright (c) 2018 Software Mansion', url: 'https://github.com/software-mansion/react-native-screens' },
  {
    name: 'react-native-safe-area-context',
    license: 'MIT',
    copyright: 'Copyright (c) 2019 Th3rd Wave',
    url: 'https://github.com/AppAndFlow/react-native-safe-area-context',
  },
  {
    name: 'Async Storage',
    license: 'MIT',
    copyright: 'Copyright (c) 2015-present, Facebook, Inc.',
    url: 'https://github.com/react-native-async-storage/async-storage',
  },
  { name: 'Zustand', license: 'MIT', copyright: 'Copyright (c) 2019 Paul Henschel', url: 'https://github.com/pmndrs/zustand' },
  { name: 'RevenueCat Purchases', license: 'MIT', copyright: 'Copyright (c) 2023 RevenueCat', url: 'https://github.com/RevenueCat/react-native-purchases' },
  { name: 'Supabase JS', license: 'MIT', copyright: 'Copyright (c) 2020 Supabase', url: 'https://github.com/supabase/supabase-js' },
  { name: 'PostHog React Native', license: 'MIT', copyright: 'Copyright 2020 Posthog / Hiberly, Inc.', url: 'https://github.com/PostHog/posthog-js-lite' },
  {
    name: 'Phosphor Icons',
    license: 'MIT',
    copyright: 'Copyright (c) 2020 Dustin Do (phosphor-react-native); icon designs copyright (c) Phosphor Icons',
    url: 'https://github.com/duongdev/phosphor-react-native',
  },
  { name: 'Fluent Emoji', license: 'MIT', copyright: 'Copyright (c) Microsoft Corporation.', url: 'https://github.com/microsoft/fluentui-emoji' },
  {
    name: 'Lucide icons',
    license: 'ISC',
    copyright: 'Copyright (c) Lucide Contributors 2022; portions copyright (c) Cole Bemis 2013-2022 (Feather)',
    url: 'https://github.com/lucide-icons/lucide',
  },
  { name: 'Inter typeface', license: 'SIL OFL 1.1', copyright: 'Copyright 2020 The Inter Project Authors', url: 'https://github.com/rsms/inter' },
];

export const MIT_TEXT =
  'Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files ' +
  '(the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, ' +
  'publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, ' +
  'subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or ' +
  'substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING ' +
  'BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS ' +
  'OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING ' +
  'FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';

export const ISC_TEXT =
  'Permission to use, copy, modify, and/or distribute this software for any purpose with or without fee is hereby granted, provided that ' +
  'the above copyright notice and this permission notice appear in all copies.\n\nTHE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR ' +
  'DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL ' +
  'THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, ' +
  'DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR ' +
  'PERFORMANCE OF THIS SOFTWARE.';

/** The SIL Open Font License 1.1, which the bundled Inter font ships under. */
export const OFL_TEXT = "SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007\n\nPREAMBLE The goals of the Open Font License (OFL) are to stimulate worldwide development of collaborative font projects, to support the font creation efforts of academic and linguistic communities, and to provide a free and open framework in which fonts may be shared and improved in partnership with others.\n\nThe OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves. The fonts, including any derivative works, can be bundled, embedded, redistributed and/or sold with any software provided that any reserved names are not used by derivative works. The fonts and derivatives, however, cannot be released under any other type of license. The requirement for fonts to remain under this license does not apply to any document created using the fonts or their derivatives.\n\nDEFINITIONS \"Font Software\" refers to the set of files released by the Copyright Holder(s) under this license and clearly marked as such. This may include source files, build scripts and documentation.\n\n\"Reserved Font Name\" refers to any names specified as such after the copyright statement(s).\n\n\"Original Version\" refers to the collection of Font Software components as distributed by the Copyright Holder(s).\n\n\"Modified Version\" refers to any derivative made by adding to, deleting, or substituting -- in part or in whole -- any of the components of the Original Version, by changing formats or by porting the Font Software to a new environment.\n\n\"Author\" refers to any designer, engineer, programmer, technical writer or other person who contributed to the Font Software.\n\nPERMISSION & CONDITIONS Permission is hereby granted, free of charge, to any person obtaining a copy of the Font Software, to use, study, copy, merge, embed, modify, redistribute, and sell modified and unmodified copies of the Font Software, subject to the following conditions:\n\n1) Neither the Font Software nor any of its individual components, in Original or Modified Versions, may be sold by itself.\n\n2) Original or Modified Versions of the Font Software may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license. These can be included either as stand-alone text files, human-readable headers or in the appropriate machine-readable metadata fields within text or binary files as long as those fields can be easily viewed by the user.\n\n3) No Modified Version of the Font Software may use the Reserved Font Name(s) unless explicit written permission is granted by the corresponding Copyright Holder. This restriction only applies to the primary font name as presented to the users.\n\n4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software shall not be used to promote, endorse or advertise any Modified Version, except to acknowledge the contribution(s) of the Copyright Holder(s) and the Author(s) or with their explicit written permission.\n\n5) The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this license, and must not be distributed under any other license. The requirement for fonts to remain under this license does not apply to any document created using the Font Software.\n\nTERMINATION This license becomes null and void if any of the above conditions are not met.\n\nDISCLAIMER THE FONT SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM OTHER DEALINGS IN THE FONT SOFTWARE.";

export function licenseText(n: Notice): string {
  return n.license === 'MIT' ? MIT_TEXT : n.license === 'ISC' ? ISC_TEXT : OFL_TEXT;
}

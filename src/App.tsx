/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import PotatoRunner from './components/Game';

export default function App() {
  // Using the provided character image URL
  const characterImageUrl = "https://storage.googleapis.com/static.ai.studio/cwadim3drhtiv5lhquxzx5/image_1742534121.png";

  return (
    <div className="min-h-screen bg-stone-100">
      <PotatoRunner characterImageUrl={characterImageUrl} />
    </div>
  );
}

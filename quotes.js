// Real quotes from athletes and anime characters, shared by the note and Mochi.
window.QUOTES = [
  // ---- sport ----
  { q: 'Hard work beats talent when talent doesn’t work hard.', by: 'Tim Notke', src: 'basketball coach' },
  { q: 'I hated every minute of training, but I said, “Don’t quit. Suffer now and live the rest of your life as a champion.”', by: 'Muhammad Ali' },
  { q: 'Some people want it to happen, some wish it would happen, others make it happen.', by: 'Michael Jordan' },
  { q: 'I’ve failed over and over and over again in my life. And that is why I succeed.', by: 'Michael Jordan' },
  { q: 'The moment you give up is the moment you let someone else win.', by: 'Kobe Bryant' },
  { q: 'Everything negative – pressure, challenges – is all an opportunity for me to rise.', by: 'Kobe Bryant' },
  { q: 'Today I will do what others won’t, so tomorrow I can accomplish what others can’t.', by: 'Jerry Rice' },
  { q: 'Talent without working hard is nothing.', by: 'Cristiano Ronaldo' },
  { q: 'Discipline is doing what you hate to do, but doing it like you love it.', by: 'Mike Tyson' },
  { q: 'Success is no accident. It is hard work, perseverance, learning, studying, sacrifice and most of all, love of what you are doing.', by: 'Pelé' },
  { q: 'Don’t count the days, make the days count.', by: 'Muhammad Ali' },
  { q: 'You are in danger of living a life so comfortable and soft that you will die without ever realizing your true potential.', by: 'David Goggins' },
  { q: 'Who’s gonna carry the boats?', by: 'David Goggins' },
  { q: 'You miss 100% of the shots you don’t take.', by: 'Wayne Gretzky' },
  { q: 'It’s not whether you get knocked down, it’s whether you get up.', by: 'Vince Lombardi' },
  { q: 'Champions keep playing until they get it right.', by: 'Billie Jean King' },

  // ---- anime ----
  { q: 'A dropout will beat a genius through hard work.', by: 'Rock Lee', src: 'Naruto' },
  { q: 'Hard work is worthless for those that don’t believe in themselves.', by: 'Naruto Uzumaki', src: 'Naruto' },
  { q: 'Those who cannot acknowledge themselves will eventually fail.', by: 'Itachi Uchiha', src: 'Naruto' },
  { q: 'If you win, you live. If you lose, you die. If you don’t fight, you can’t win!', by: 'Eren Yeager', src: 'Attack on Titan' },
  { q: 'When the world shoves you around, you just gotta stand up and shove back. It’s not like somebody’s gonna save you if you start babbling excuses.', by: 'Roronoa Zoro', src: 'One Piece' },
  { q: 'If you don’t take risks, you can’t create a future!', by: 'Monkey D. Luffy', src: 'One Piece' },
  { q: 'Stand up and walk. Keep moving forward. You’ve got two good legs.', by: 'Edward Elric', src: 'Fullmetal Alchemist' },
  { q: 'Go beyond! Plus Ultra!', by: 'All Might', src: 'My Hero Academia' },
  { q: 'Don’t believe in yourself. Believe in me who believes in you!', by: 'Kamina', src: 'Gurren Lagann' },
  { q: '100 push-ups, 100 sit-ups, 100 squats and a 10km run. Every single day!', by: 'Saitama', src: 'One-Punch Man' },
];

window.pickQuote = (() => {
  let bag = [];
  return () => {
    if (!bag.length) bag = [...window.QUOTES].sort(() => Math.random() - 0.5);
    return bag.pop();
  };
})();

window.citeOf = (x) => `— ${x.by}${x.src ? `, ${x.src}` : ''}`;

/* ================= TEXT ================= */
const PORTRAIT_TEXT=[
  'A stern man in a black coat. The plate reads: Aldric Vane, master of the house. His eyes seem to follow you.',
  'A woman with a sad smile. Elara Vane. Dust covers every frame in the hall except hers.',
  'A little girl clutching a doll. The nameplate has been scraped away with something sharp.'
];
const DIARY='Aldric has lit the dining table again, candle after candle, as if a feast were coming.\n\nWhen the clock strikes the hour that matches their number, the house will listen. I have hidden the cellar key where time itself is kept.\n\nThe hearth remembers the order of the colored books beside it. Press them as it says, and the shelf will show you what I hid.\n\nIf you read this, do not let it see you hesitate.';
const PAGE='The vault beneath the house answers to three numbers, in this order:\n\nI. The hour the clock must show.\nII. The chairs that wait at the table.\nIII. The portraits in the entrance hall.\n\nSet them true and the iron safe will open.';
const WHISPERS=['"...stay..."','"She is still here."','"Count them. Count them all."','"It is so cold down here."','"Behind you."'];

function hint(){if(chapter===2)return hint2();if(chapter===3)return hint3();if(chapter===4)return hint4();if(chapter===5)return hint5();if(chapter===6)return hint6();if(chapter===7)return hint7();if(chapter===8)return hint8();
  let t;
  if(!S.brass){
    t=!S.diary?'Search the library. Desks and shelves keep secrets.':'The diary speaks of candles and a clock. Both are in the dining room. Count carefully.';
  }else if(!S.safe){
    t=!S.page?(S.books?'A book in the library now sticks out from the shelf. Look for a glint.':'The library hearth has a rhyme about the colored books on the left shelf. Press them in order.'):'Three numbers in order: the clock hour, the chairs, the portraits. The safe is in the cellar.';
  }else if(!S.iron){
    t='Read the vellum scrap in your journal (J). Light the four candles in the order of the rhyme.';
  }else{
    t='The iron key fits the front door in the entrance hall.';
  }
  say('Hint: '+t,6);
}

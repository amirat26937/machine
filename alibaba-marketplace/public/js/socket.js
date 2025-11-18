// Client-side helper for Socket.IO realtime chat. Uses global `io` from CDN.
(function(){
  function connect(token){
    if (typeof io === 'undefined') return { connected: false, send: ()=>{}, join: ()=>{} };
    const socket = io({ auth: { token } });
    return {
      socket,
      connected: true,
      on(ev, cb){ socket.on(ev, cb); },
      join(threadId){ socket.emit('joinThread', threadId); },
      send(threadId, text){ socket.emit('message', { threadId, text }); }
    };
  }

  window.RealtimeChat = { connect };
})();

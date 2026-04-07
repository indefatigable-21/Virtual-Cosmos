import React, { useEffect, useRef, useCallback } from "react";
import * as PIXI from "pixi.js";
import { useCosmosStore } from "../store/cosmosStore";

const PROXIMITY_RADIUS = 120;
const AVATAR_RADIUS = 20;
const CANVAS_WIDTH = 1400;
const CANVAS_HEIGHT = 900;

function hexToNumber(hex) {
  return parseInt(hex.replace("#", ""), 16);
}

function lerpColor(c1, c2, t) {
  const r1 = (c1 >> 16) & 0xff, g1 = (c1 >> 8) & 0xff, b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff, g2 = (c2 >> 8) & 0xff, b2 = c2 & 0xff;
  return (
    (Math.round(r1 + (r2 - r1) * t) << 16) |
    (Math.round(g1 + (g2 - g1) * t) << 8) |
    Math.round(b1 + (b2 - b1) * t)
  );
}

export default function CosmosCanvas({ posRef, sendMove }) {
  const containerRef = useRef(null);
  const appRef = useRef(null);
  const userSpritesRef = useRef(new Map()); // socketId → { container, nameText, ring }
  const myAvatarRef = useRef(null);
  const proxRingsRef = useRef(new Map()); // socketId → Graphics (proximity lines)
  const bgStarsRef = useRef(null);
  const rafRef = useRef(null);

  const { myUser, users, proximityConnections } = useCosmosStore();

  // Initialize PIXI
  useEffect(() => {
    if (!containerRef.current || appRef.current) return;

    const app = new PIXI.Application({
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: 0x03050F,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    containerRef.current.appendChild(app.view);
    appRef.current = app;

    // Background nebula effect
    const bgGfx = new PIXI.Graphics();
    bgGfx.beginFill(0x0D1530, 0.5);
    bgGfx.drawEllipse(CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.4, 500, 350);
    bgGfx.endFill();
    bgGfx.filters = [new PIXI.BlurFilter(80)];
    app.stage.addChild(bgGfx);

    const bgGfx2 = new PIXI.Graphics();
    bgGfx2.beginFill(0x1a0D30, 0.3);
    bgGfx2.drawEllipse(CANVAS_WIDTH * 0.2, CANVAS_HEIGHT * 0.7, 350, 250);
    bgGfx2.endFill();
    bgGfx2.filters = [new PIXI.BlurFilter(60)];
    app.stage.addChild(bgGfx2);

    // Stars
    const starContainer = new PIXI.Container();
    for (let i = 0; i < 200; i++) {
      const star = new PIXI.Graphics();
      const size = Math.random() * 1.5 + 0.3;
      const alpha = Math.random() * 0.7 + 0.1;
      star.beginFill(0xFFFFFF, alpha);
      star.drawCircle(0, 0, size);
      star.endFill();
      star.x = Math.random() * CANVAS_WIDTH;
      star.y = Math.random() * CANVAS_HEIGHT;
      star._baseAlpha = alpha;
      star._twinkleSpeed = Math.random() * 0.02 + 0.005;
      star._twinkleOffset = Math.random() * Math.PI * 2;
      starContainer.addChild(star);
    }
    app.stage.addChild(starContainer);
    bgStarsRef.current = starContainer;

    // Proximity connections layer
    const proxLayer = new PIXI.Graphics();
    proxLayer.name = "proxLayer";
    app.stage.addChild(proxLayer);

    // Users layer
    const usersLayer = new PIXI.Container();
    usersLayer.name = "usersLayer";
    app.stage.addChild(usersLayer);

    // Animate stars
    let tick = 0;
    app.ticker.add(() => {
      tick += 0.016;
      starContainer.children.forEach((s) => {
        s.alpha = s._baseAlpha * (0.5 + 0.5 * Math.sin(tick * s._twinkleSpeed * 60 + s._twinkleOffset));
      });
    });

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      app.destroy(true, { children: true, texture: true });
      appRef.current = null;
    };
  }, []);

  // Create avatar sprite for a user
  const createAvatar = useCallback((socketId, userData, isMe = false) => {
    const app = appRef.current;
    if (!app) return null;

    const usersLayer = app.stage.getChildByName("usersLayer");
    const color = hexToNumber(userData.color || "#4F8EF7");

    const container = new PIXI.Container();

    // Proximity ring (animated)
    if (isMe) {
      const proxRing = new PIXI.Graphics();
      proxRing.lineStyle(1, 0x4F8EF7, 0.2);
      proxRing.drawCircle(0, 0, PROXIMITY_RADIUS);
      proxRing.name = "proxRing";
      container.addChild(proxRing);
    }

    // Glow
    const glow = new PIXI.Graphics();
    glow.beginFill(color, 0.15);
    glow.drawCircle(0, 0, AVATAR_RADIUS * 2);
    glow.endFill();
    glow.filters = [new PIXI.BlurFilter(8)];
    container.addChild(glow);

    // Avatar circle
    const circle = new PIXI.Graphics();
    circle.lineStyle(2, 0xFFFFFF, 0.3);
    circle.beginFill(color, 0.9);
    circle.drawCircle(0, 0, AVATAR_RADIUS);
    circle.endFill();
    container.addChild(circle);

    // Initials text
    const initials = (userData.username || "?").slice(0, 2).toUpperCase();
    const text = new PIXI.Text(initials, {
      fontFamily: "Space Mono",
      fontSize: 11,
      fill: 0xFFFFFF,
      fontWeight: "700",
    });
    text.anchor.set(0.5);
    container.addChild(text);

    // Username label
    const label = new PIXI.Text(userData.username || "Unknown", {
      fontFamily: "DM Sans",
      fontSize: 12,
      fill: 0xE8F4FF,
      align: "center",
    });
    label.anchor.set(0.5, 0);
    label.y = AVATAR_RADIUS + 6;
    if (isMe) {
      label.style.fill = 0x7BE8FF;
      label.text = `${userData.username} (you)`;
    }
    container.addChild(label);

    container.x = userData.position?.x || 400;
    container.y = userData.position?.y || 300;

    if (isMe) {
      container.zIndex = 10;
      myAvatarRef.current = container;
    }

    usersLayer.addChild(container);
    usersLayer.sortChildren();

    return container;
  }, []);

  // Draw my avatar when myUser is set
  useEffect(() => {
    if (!myUser || !appRef.current) return;
    if (myAvatarRef.current) return; // already created

    const container = createAvatar("__me__", myUser, true);
    if (container) {
      posRef.current = { x: myUser.position.x, y: myUser.position.y };
      container.x = myUser.position.x;
      container.y = myUser.position.y;
    }
  }, [myUser, createAvatar]);

  // Add/remove other users
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;

    const usersLayer = app.stage.getChildByName("usersLayer");
    const currentIds = new Set(userSpritesRef.current.keys());

    users.forEach((userData, socketId) => {
      if (!userSpritesRef.current.has(socketId)) {
        const container = createAvatar(socketId, userData, false);
        if (container) {
          userSpritesRef.current.set(socketId, container);
        }
      }
      currentIds.delete(socketId);
    });

    // Remove sprites for disconnected users
    currentIds.forEach((socketId) => {
      const sprite = userSpritesRef.current.get(socketId);
      if (sprite && usersLayer) {
        usersLayer.removeChild(sprite);
        sprite.destroy({ children: true });
      }
      userSpritesRef.current.delete(socketId);
    });
  }, [users, createAvatar]);

  // Update positions from RAF loop
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;

    const loop = () => {
      if (!appRef.current) return;

      // Update my avatar
      if (myAvatarRef.current && posRef.current) {
        myAvatarRef.current.x = posRef.current.x;
        myAvatarRef.current.y = posRef.current.y;
      }

      // Update other users
      users.forEach((userData, socketId) => {
        const sprite = userSpritesRef.current.get(socketId);
        if (sprite && userData.position) {
          sprite.x += (userData.position.x - sprite.x) * 0.15; // smooth lerp
          sprite.y += (userData.position.y - sprite.y) * 0.15;
        }
      });

      // Draw proximity connection lines
      const proxLayer = app.stage.getChildByName("proxLayer");
      if (proxLayer && myUser) {
        proxLayer.clear();

        proximityConnections.forEach((peer) => {
          const peerSprite = userSpritesRef.current.get(peer.socketId);
          if (!peerSprite || !myAvatarRef.current) return;

          const mx = myAvatarRef.current.x;
          const my = myAvatarRef.current.y;
          const px = peerSprite.x;
          const py = peerSprite.y;
          const dist = Math.sqrt((mx - px) ** 2 + (my - py) ** 2);
          const alpha = Math.max(0, 1 - dist / PROXIMITY_RADIUS) * 0.6;

          proxLayer.lineStyle(1.5, hexToNumber(peer.color || "#4F8EF7"), alpha);
          proxLayer.moveTo(mx, my);
          proxLayer.lineTo(px, py);

          // Pulsing mid-dot
          proxLayer.beginFill(0x4F8EF7, alpha * 0.8);
          proxLayer.drawCircle((mx + px) / 2, (my + py) / 2, 2);
          proxLayer.endFill();
        });
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [users, myUser, proximityConnections, posRef]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full"
      style={{ cursor: "crosshair" }}
    />
  );
}

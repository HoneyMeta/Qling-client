# Token 閰嶇疆璇存槑

## 闂鎻忚堪

鐢ㄦ埛鍙嶉 token 缁忓父杩囨湡锛岀壒鍒槸鍏抽棴杞欢鍚庨噸鏂版墦寮€鏃躲€傞渶瑕佸疄鐜伴暱鏈?token 鏈哄埗銆?

## 瑙ｅ喅鏂规

### 瀹㈡埛绔敼杩涳紙宸插畬鎴愶級

1. **鑷姩鍒锋柊杩囨湡 Token**
   - 鍦ㄥ簲鐢ㄥ惎鍔ㄦ椂锛屽鏋滄娴嬪埌 access token 宸茶繃鏈熸垨鍗冲皢杩囨湡锛?鍒嗛挓鍐咃級锛屼細鑷姩浣跨敤 refresh token 鍒锋柊
   - 鏂囦欢锛歚src/services/QlingAuth.ts`

2. **澧炲姞 fallback 杩囨湡鏃堕棿**
   - 灏嗛粯璁?token 鍒锋柊鍛ㄦ湡浠?13 鍒嗛挓澧炲姞鍒?7 澶?
   - 杩欐槸鍦ㄦ棤娉曡В鏋?JWT token 鏃剁殑澶囩敤鏂规

3. **鏀硅繘鏃ュ織**
   - 娣诲姞璇︾粏鐨?token 杩囨湡鏃堕棿鍜屽埛鏂版椂闂存棩蹇?
   - 渚夸簬璋冭瘯 token 鐩稿叧闂

### 鍚庣閰嶇疆锛堥渶瑕佷慨鏀癸級

**閲嶈锛?* 瀹㈡埛绔殑鏀硅繘鍙槸娌绘爣锛岃褰诲簳瑙ｅ喅闂锛岄渶瑕佸湪鍚庣鏈嶅姟鍣ㄩ厤缃暱鏈?token銆?

#### 鎺ㄨ崘閰嶇疆

```javascript
// JWT Token 閰嶇疆
const TOKEN_CONFIG = {
  // Access Token 鏈夋晥鏈燂細7 澶?
  accessTokenExpiry: '7d',  // 鎴?7 * 24 * 60 * 60 (绉?

  // Refresh Token 鏈夋晥鏈燂細14 澶?
  refreshTokenExpiry: '14d', // 鎴?14 * 24 * 60 * 60 (绉?
};
```

#### 鍚庣瀹炵幇绀轰緥锛圢ode.js + jsonwebtoken锛?

```javascript
const jwt = require('jsonwebtoken');

// 鐢熸垚 Access Token
function generateAccessToken(userId) {
  return jwt.sign(
    { userId, type: 'access' },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }  // 7 澶╂湁鏁堟湡
  );
}

// 鐢熸垚 Refresh Token
function generateRefreshToken(userId) {
  return jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '14d' }  // 14 澶╂湁鏁堟湡
  );
}
```

#### 闇€瑕佷慨鏀圭殑鍚庣鎺ュ彛

1. **鐧诲綍鎺ュ彛** (`/api/auth/login`)
   - 杩斿洖 7 澶╂湁鏁堟湡鐨?access token
   - 杩斿洖 14 澶╂湁鏁堟湡鐨?refresh token

2. **娉ㄥ唽鎺ュ彛** (`/api/auth/register`)
   - 杩斿洖 7 澶╂湁鏁堟湡鐨?access token
   - 杩斿洖 14 澶╂湁鏁堟湡鐨?refresh token

3. **鍒锋柊鎺ュ彛** (`/api/auth/refresh`)
   - 楠岃瘉 refresh token锛?4澶╂湁鏁堟湡锛?
   - 杩斿洖鏂扮殑 7 澶╂湁鏁堟湡 access token
   - 杩斿洖鏂扮殑 14 澶╂湁鏁堟湡 refresh token

## Token 鐢熷懡鍛ㄦ湡

```
鐢ㄦ埛鐧诲綍
  鈫?
鑾峰緱 Access Token (7澶? + Refresh Token (14澶?
  鈫?
淇濆瓨鍒?localStorage
  鈫?
搴旂敤杩愯鏈熼棿锛?
  - Token 杩囨湡鍓?2 鍒嗛挓鑷姩鍒锋柊
  - 鑾峰緱鏂扮殑 Access Token (7澶? + Refresh Token (14澶?
  鈫?
搴旂敤鍏抽棴鍚庨噸鏂版墦寮€锛?
  - 妫€鏌?Access Token 鏄惁杩囨湡
  - 濡傛灉杩囨湡锛屼娇鐢?Refresh Token 鑷姩鍒锋柊
  - 濡傛灉 Refresh Token 涔熻繃鏈燂紙瓒呰繃14澶╂湭浣跨敤锛夛紝闇€瑕侀噸鏂扮櫥褰?
```

## 瀹夊叏寤鸿

1. **Refresh Token 杞崲**
   - 姣忔鍒锋柊鏃讹紝杩斿洖鏂扮殑 refresh token
   - 浣挎棫鐨?refresh token 澶辨晥
   - 闃叉 token 琚洍鐢?

2. **璁惧缁戝畾**
   - 灏?refresh token 涓庤澶?ID 缁戝畾
   - 瀹㈡埛绔凡瀹炵幇璁惧 ID 鐢熸垚锛坄qling_device_id`锛?

3. **Token 鎾ら攢**
   - 鍦ㄦ暟鎹簱涓褰曟椿璺冪殑 refresh token
   - 鏀寔鐢ㄦ埛涓诲姩鎾ら攢鐗瑰畾璁惧鐨勭櫥褰?

4. **HTTPS**
   - 纭繚鎵€鏈?API 璇锋眰浣跨敤 HTTPS
   - 闃叉 token 鍦ㄤ紶杈撹繃绋嬩腑琚埅鑾?

## 娴嬭瘯楠岃瘉

閰嶇疆瀹屾垚鍚庯紝璇锋祴璇曚互涓嬪満鏅細

1. 鉁?鐢ㄦ埛鐧诲綍鍚庯紝7澶╁唴鏃犻渶閲嶆柊鐧诲綍
2. 鉁?鍏抽棴搴旂敤鍚庨噸鏂版墦寮€锛宼oken 鑷姩鍒锋柊
3. 鉁?搴旂敤杩愯鏈熼棿锛宼oken 鍦ㄨ繃鏈熷墠鑷姩鍒锋柊
4. 鉁?14澶╁悗 refresh token 杩囨湡锛岄渶瑕侀噸鏂扮櫥褰?
5. 鉁?澶氳澶囩櫥褰曪紝姣忎釜璁惧鐙珛绠＄悊 token

## 瀹㈡埛绔棩蹇?

鍚敤璇︾粏鏃ュ織鍚庯紝鍙互鍦ㄦ帶鍒跺彴鐪嬪埌锛?

```
[杞荤伒鍔╂墜] 鎭㈠浼氳瘽鎴愬姛
[杞荤伒鍔╂墜] Token 灏嗕簬 2026-01-30 10:30:00 杩囨湡 (604800绉掑悗)锛屽皢鍦?604680绉掑悗鍒锋柊
[杞荤伒鍔╂墜] Token 鍒锋柊鎴愬姛
```

濡傛灉 token 宸茶繃鏈燂細

```
[杞荤伒鍔╂墜] 鎭㈠浼氳瘽鎴愬姛
[杞荤伒鍔╂墜] Token 宸茶繃鏈熸垨鍗冲皢杩囨湡锛岀珛鍗冲埛鏂?
[杞荤伒鍔╂墜] Token 鍒锋柊鎴愬姛
```

## 鐩稿叧鏂囦欢

- 瀹㈡埛绔細`ai-desktop-assistant-react/src/services/QlingAuth.ts`
- 鍚庣锛氶渶瑕佸湪鍚庣鏈嶅姟鍣?(http://your-backend-host:4000) 閰嶇疆


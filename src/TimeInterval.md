```javascript
function formatTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function App() {
  const [elapsedMs, setElapsedMs] = useState(0);

  const intervalRef = useRef(null);
  const startedAtRef = useRef(0);
  const elapsedRef = useRef(0);

  useEffect(() => {
    return () => {
      window.clearInterval(intervalRef.current);
    };
  }, []);

  function stopClock() {
    window.clearInterval(intervalRef.current);
    intervalRef.current = null;
  }

  function startClock() {
    startedAtRef.current = Date.now();
    intervalRef.current = window.setInterval(() => {
      setElapsedMs(elapsedRef.current + Date.now() - startedAtRef.current);
    }, 200);
  }

  async function startRecording() {
    elapsedRef.current = 0;
    setElapsedMs(0);
    startClock();
  }

  function pauseRecording() {
    stopClock();
    elapsedRef.current += Date.now() - startedAtRef.current;
    setElapsedMs(elapsedRef.current);
  }

  function resumeRecording() {
    startClock();
  }

  function stopRecording() {
    if (!paused) {
      elapsedRef.current += Date.now() - startedAtRef.current;
    }

    stopClock();
    setElapsedMs(elapsedRef.current);
  }

  function resetRecording() {
    elapsedRef.current = 0;
    setElapsedMs(0);
  }
}
```

Let's take a complete practical example with actual numbers. We'll follow the values of all three variables so you can see exactly what happens.

We'll assume your code is:

```
// Start clock
function startClock() {
  startedAtRef.current = Date.now();

  intervalRef.current = setInterval(() => {
    setElapsedMs(
      elapsedRef.current + Date.now() - startedAtRef.current
    );
  }, 200);
}

// Pause recording
function pauseRecording() {
  clearInterval(intervalRef.current);
  intervalRef.current = null;

  elapsedRef.current += Date.now() - startedAtRef.current;
}
```

## **Step 1. Start recording**

Suppose the clock starts at timestamp `100000`.

```
startedAtRef.current = 100000;
elapsedRef.current = 0;
elapsedMs = 0;
```

## **Step 2. Interval runs every 200ms**

| Date.now() | Calculation           | elapsedMs |
| ---------- | --------------------- | --------- |
| 100200     | 0 + (100200 - 100000) | 200       |
| 100400     | 0 + (100400 - 100000) | 400       |
| 100600     | 0 + (100600 - 100000) | 600       |
| 100800     | 0 + (100800 - 100000) | 800       |

At this point, the values are:

**Current values**

`elapsedMs`&#x20;

# **800 ms**

`elapsedRef.current` **0 ms**

`startedAtRef.current` **100000**

Important: The interval has updated `elapsedMs`, but `elapsedRef.current` is still zero.

## **Step 3. You pause recording**

Suppose `Date.now()` is now `100800`.

Your pause function executes:

```
elapsedRef.current += Date.now() - startedAtRef.current;
```

Substitute the values:

```
elapsedRef.current = 0 + (100800 - 100000);
```

Result:

```
elapsedRef.current = 800;
```

Now:

| Variable               | Value  |
| ---------------------- | ------ |
| `elapsedMs`            | 800 ms |
| `elapsedRef.current`   | 800 ms |
| `startedAtRef.current` | 100000 |

**Nothing becomes 1600 ms.** We have simply saved the 800 ms in the ref.

## **Step 4. You remain paused for 5 seconds**

Nothing happens to the timer because the interval was cleared.

The values remain:

```
elapsedMs = 800;
elapsedRef.current = 800;
```

## **Step 5. You resume recording**

Suppose you resume at timestamp `105800`.

Your `startClock()` executes:

```
startedAtRef.current = Date.now();
```

Now:

```
startedAtRef.current = 105800;
elapsedRef.current = 800;
```

Notice that the previous 800 ms is still saved!

## **Step 6. Interval runs again**

After 200 ms:

```
Date.now() = 106000;
```

Your calculation:

```
setElapsedMs(
  elapsedRef.current + Date.now() - startedAtRef.current
);
```

Substitute:

```
setElapsedMs(800 + 106000 - 105800);
```

Result:

```
setElapsedMs(1000);
```

After another 200 ms:

```
Date.now() = 106200;
```

Calculation:

```
setElapsedMs(800 + 106200 - 105800);
```

Result:

```
setElapsedMs(1200);
```

Timer continues from 800 ms

## **Complete timeline**

1. **Start recording**
   # **0 ms**
   Timestamp: 100000
2. **Record for 800 ms**
   # **800 ms**
   Timestamp: 100800
3. **Pause**
   # **800 ms**
   Save 800 ms into elapsedRef.current.
4. **Wait 5 seconds**
   # **800 ms**
   Paused time is not counted.
5. **Resume and record another 200 ms**
   # **1000 ms**
6. **Record another 200 ms**
   # **1200 ms**

**The most important thing to understand:**

`setElapsedMs()` calculates and displays the current total time. It does not save that time into `elapsedRef.current`.

`elapsedRef.current += ...` saves the completed recording session's time when you pause.

That's why we need both calculations.

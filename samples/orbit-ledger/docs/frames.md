# Frames

An instrument sends one line of text per reading:

```
<sensor>;<time in seconds>;<value><unit>;<checksum>
north-mast;1766480400;-3.4C;5b
```

The checksum is the sum of the characters before the last semicolon, modulo
256, written as two hexadecimal digits. A frame with another checksum is
dropped and counted.

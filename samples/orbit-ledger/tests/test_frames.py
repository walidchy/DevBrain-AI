import unittest

from tools.calibration import Calibration, calibrate
from tools.frames import checksum, parse


class FrameTest(unittest.TestCase):
    def test_reads_a_frame(self):
        body = "dome;1766480400;12.5C"
        frame = parse(f"{body};{checksum(body)}")
        self.assertEqual((frame.sensor, frame.value, frame.unit), ("dome", 12.5, "C"))

    def test_drops_a_changed_frame(self):
        self.assertIsNone(parse("dome;1766480400;12.5C;00"))

    def test_gain_comes_before_offset(self):
        self.assertEqual(calibrate(10, Calibration(gain=2, offset=0.5)), 20.5)


if __name__ == "__main__":
    unittest.main()

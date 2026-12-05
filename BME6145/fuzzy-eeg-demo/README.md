# Fuzzy Confidence Scoring for Wearable Sleep EEG

BME6145 course project. The program converts a 30-second EEG and accelerometer epoch into a quality score, displays rule strengths, and outputs USE, DOWN-WEIGHT, or FLAG.

## Run

```bash
python -m pip install numpy
python bme6145_scoring_demo.py
python bme6145_scoring_demo.py --synthetic
python bme6145_scoring_demo.py --self-check
```

- The worked example returns **0.375 → FLAG** using the assumed inputs from the report.
- The synthetic signal demo runs the full feature extraction and Mamdani inference pipeline and returns **0.500 → DOWN-WEIGHT**.
- The self-check verifies both 50 and 60 Hz synthetic modes, rule strengths, and flatline handling.

To score your own synchronized epoch, run `python bme6145_scoring_demo.py --csv epoch.csv --mains 50`. The CSV must have 7,680 samples at 256 Hz and the header `eeg,ax,ay,az`. Acceleration is in g. EEG amplitude can use any consistent unit. To enable ADC clipping detection, pass `--clip-level` in the same EEG units.

Feature scaling, rules, and thresholds are design assumptions. The synthetic run checks the software path. Evaluation on annotated EEG and hardware profiling are future work.

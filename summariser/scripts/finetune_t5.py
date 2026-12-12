"""Fine-tune the summariser model on synthetic pairs.

    python scripts/make_synthetic_pairs.py --count 200
    python scripts/finetune_t5.py --base google/flan-t5-base --data data/synthetic_pairs.jsonl \
        --out models/craftvision-t5 --epochs 5

Then point the service at the result:
    SUMMARISER_MODEL=<absolute path to models/craftvision-t5>

Needs requirements-models.txt. Runs on CPU, but a GPU is much faster.
"""
import argparse
import json
import random

from transformers import (
    AutoModelForSeq2SeqLM,
    AutoTokenizer,
    DataCollatorForSeq2Seq,
    Seq2SeqTrainer,
    Seq2SeqTrainingArguments,
)


def load_pairs(path: str) -> list[dict]:
    with open(path, encoding="utf-8") as fh:
        return [json.loads(line) for line in fh if line.strip()]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="google/flan-t5-base")
    parser.add_argument("--data", default="data/synthetic_pairs.jsonl")
    parser.add_argument("--out", default="models/craftvision-t5")
    parser.add_argument("--epochs", type=int, default=5)
    parser.add_argument("--lr", type=float, default=3e-4)
    parser.add_argument("--batch", type=int, default=8)
    parser.add_argument("--val-fraction", type=float, default=0.1)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()

    pairs = load_pairs(args.data)
    random.Random(args.seed).shuffle(pairs)
    n_val = max(1, int(len(pairs) * args.val_fraction))
    val, train = pairs[:n_val], pairs[n_val:]

    tokenizer = AutoTokenizer.from_pretrained(args.base)
    model = AutoModelForSeq2SeqLM.from_pretrained(args.base)

    def encode(rows: list[dict]) -> list[dict]:
        enc = tokenizer([r["input"] for r in rows], max_length=512, truncation=True)
        labels = tokenizer(text_target=[r["target"] for r in rows], max_length=256, truncation=True)
        return [{"input_ids": i, "attention_mask": m, "labels": l}
                for i, m, l in zip(enc["input_ids"], enc["attention_mask"], labels["input_ids"])]

    train_ds, val_ds = encode(train), encode(val)

    training_args = Seq2SeqTrainingArguments(
        output_dir=args.out + "-checkpoints",
        num_train_epochs=args.epochs,
        learning_rate=args.lr,
        per_device_train_batch_size=args.batch,
        per_device_eval_batch_size=args.batch,
        eval_strategy="epoch",
        save_strategy="no",
        logging_steps=10,
        report_to="none",
        seed=args.seed,
    )
    trainer = Seq2SeqTrainer(
        model=model,
        args=training_args,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        data_collator=DataCollatorForSeq2Seq(tokenizer, model=model),
    )
    trainer.train()
    metrics = trainer.evaluate()
    print("Final validation metrics:", metrics)

    trainer.save_model(args.out)
    tokenizer.save_pretrained(args.out)
    print(f"Saved fine-tuned model to {args.out}")
    print(f"Set SUMMARISER_MODEL to the absolute path of {args.out} to use it.")


if __name__ == "__main__":
    main()

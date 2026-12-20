; Lower switchable 2 KiB banks are mapped at $1000. Code shared across
; switches and the display kernel live in the upper 2 KiB at $1800.
lap=$84
foam=$86
air=$83
gates=$81
ended=$82
angle=$80
score=$85
tick=$87
oldy=$8a
face=$8b
sound=$8c
note=$8d
spin=$8e
fire=$8f
tx=$90
ty=$91
cy=$93
craftX=$94
waveX=$95
wakePtr=$96
bank=$98
keys=$9f
shape=$a0
ink=$cc
WSYNC=$42
PF0=$4d
PF1=$4e
PF2=$4f
    rorg $1000
Logic
    inc tick
    lda $282
    and #1
    bne Move
    jmp ResetState
Move
    lda $280
    eor #255
    sta keys
    and #$f0
    beq Bob
    lsr
    lsr
    lsr
    lsr
    tax
    lda Dir,x
    sta face
    lda keys
    and #$40
    beq East
    lda tx
    cmp #17
    bcc East
    dec tx
East
    lda keys
    bpl Bob
    lda tx
    cmp #142
    bcs Bob
    inc tx
Bob
    lda ended
    bne Action
    lda spin
    lsr
    lsr
    clc
    ldx gates
    adc TurnOffset,x
    tax
    lda Line,x
    sta angle
    lda lap
    cmp #1
    bne MoveY
    lda #87
    sec
    sbc angle
    sta angle
MoveY
Action
    lda ended
    beq Race
    lda keys
    and #$10
    bne RetryKey
    lda $4c
    bmi Arm
RetryKey
    lda ended
    cmp #2
    bne EndWait
    jmp ResetState
Arm
    lda #2
    sta ended
EndWait
    rts
Race
    ldx air
    beq OnWater
    dec air
    bne Falling
    lda #16
    sta foam
Falling
    dex
    lda Arc,x
    sta ty
OnWater
    ldx gates
    lda lap
    cmp #1
    bne NormalRoute
    lda #144
    sec
    sbc Route,x
    jmp Target
NormalRoute
    lda Route,x
Target
    sta waveX
    lda tick
    and #1
    beq EvenRace
    jmp Music
EvenRace
    lda keys
    and #$10
    bne Gas
    lda $4c
    bpl Gas
    jmp Music
Gas
    lda foam
    beq Cruise
    lda keys
    and #$c0
    bne Cruise
    lda tick
    and #7
    bne Cruise
    inc spin
Cruise
    inc spin
    lda spin
    lsr
    lsr
    clc
    adc #15
    sta oldy
    lda spin
    cmp #44
    bcs Crossing
    jmp Music
Crossing
    lda tx
    sec
    sbc waveX
    clc
    adc #8
    cmp #33
    bcs Miss
    cmp #4
    bcc Edge
    cmp #29
    bcs Edge
    lda #42
    sta air
Edge
    inc score
Miss
    lda #0
    sta spin
    inc gates
    lda gates
    cmp #7
    bcs LastGate
    jmp Music
LastGate
    lda score
    cmp #5
    bcc Finish
    inc lap
    lda lap
    cmp #3
    bcs Finish
    lda #0
    sta gates
    sta score
    jmp Music
Finish
    inc ended
    lda #68
    sta waveX
    lda #18
    sta oldy
    lda score
    cmp #5
    lda #44
    bcc Lost
    lda #48
Lost
    sta spin
    rts
Arc
    .byte 29,28,27,27,26,25,25,24,23,23,22,22,22,21,21,21,21,20,20,20,20,20,20,20,20,20,21,21,21,21,22,22,22,23,23,24,25,25,26,27,27,28,29
TurnOffset
    .byte 0,11,22,33,44,55,66
Line
    .byte TURNLINE
Route
    .byte 72,33,85,118,67,28,95
Music
    lda tick
    and #31
    bne Exit
    lda tick
    lsr
    lsr
    lsr
    lsr
    lsr
    tax
    lda Song,x
    sta note
    lda #13
    sta sound
Exit
    rts
Dir
    .byte 0,4,0,0,6,5,7,6,2,3,1,1,0,4,0,0
    rend
    org $16800
    rorg $1000
Prepare
    lda #0
    ldx #43
Clear
    sta shape,x
    dex
    bpl Clear
    lda #5
    sta $44
    lda #7
    sta $45
    lda tx
    clc
    adc #3
    sta craftX
    lda #42
    sec
    sbc ty
    tay
    lda face
    beq Paint
    cmp #4
    beq Paint
    lda #8
    bne indexPose
Paint
    asl
    asl
indexPose
    tax
    lda #1
    bne Floating
    txa
    clc
    adc #24
    tax
Floating
    lda #6
    sta keys
PaintRow
    lda Colors,x
    sta ink,y
    lda Draw,x
    sta shape,y
    iny
    inx
    dec keys
    bne PaintRow
    lda foam
    beq Dry
    dec foam
    lda #$0e
    sta ink-6,y
    sta ink-5,y
    sta ink-4,y
    lda #$ff
    sta shape-6,y
    lda foam
    lsr
    tax
    lda Spray,x
    sta shape-5,y
    lda #$81
    ora shape-4,y
    sta shape-4,y
Dry
    lda spin
    lsr
    lsr
    tax
    lda #<Ring
    clc
    adc oldy
    adc RingOffset,x
    sta wakePtr
    lda #>Ring
    adc RingPage,x
    sta wakePtr+1
    rts
Spray
    .byte $81,$42,$a5,$e7,$db,$ff,$7e,$3c
RingOffset
    .byte 0,48,96,144,192,0,48,96,144,192,0,48,96
RingPage
    .byte 0,0,0,0,0,1,1,1,1,1,2,2,2
Draw
    .byte $ff,$7e,$3c,$db,$7e,$3c,0,0
    .byte $ff,$7e,$3c,$6e,$3c,$18,0,0
    .byte $ff,$7e,$3c,$db,$7e,$3c,0,0
    .byte $ff,$7e,$3c,$db,$7e,$3c,0,0
    .byte $ff,$7e,$3c,$6e,$3c,$18,0,0
    .byte $ff,$7e,$3c,$db,$7e,$3c,0,0
Colors
    .byte $0e,$36,$0e,$32,$38,$32,0,0
    .byte $0e,$36,$0e,$32,$38,$32,0,0
    .byte $0e,$36,$32,$34,$38,$32,0,0
    .byte $80,$82,$9a,$82,$84,$82,0,0
    .byte $80,$82,$9a,$82,$84,$82,0,0
    .byte $80,$82,$9a,$82,$84,$82,0,0
    rend
; Place the fixed bank at the end of a full 128 KiB cartridge.
; Stella pads shorter 3F images after their reset vectors.
    org $1f800
    rorg $1800
Start
    sei
    cld
    ldx #$ff
    txs
    lda #0
Boot
    sta $00,x
    dex
    bne Boot
    jsr ResetState
Frame
    lda #2
    sta $41
    sta $40
    sta WSYNC
    sta WSYNC
    sta WSYNC
    lda #0
    sta $40
    lda #43
    sta $296
    lda #45
    sta $3f
    lda tick
    lsr
    and #31
    sta bank
    jsr Prepare
    lda angle
    lsr
    sta $3f
    lda face
    cmp #5
    lda #0
    bcc Right
    lda #8
Right
    sta $4b
    lda tick
    and #16
    beq Spark
    lda #$0e
    bne Shine
Spark
    lda #$1e
Shine
    sta $47
    sta WSYNC
    sta $6b
    lda craftX
    sta WSYNC
    sec
Fine0
    sbc #15
    bcs Fine0
    eor #7
    asl
    asl
    asl
    asl
    sta $50
    sta $60
    lda waveX
    sta WSYNC
    sec
Fine1
    sbc #15
    bcs Fine1
    eor #7
    asl
    asl
    asl
    asl
    sta $51
    sta $61
    sta WSYNC
    sta $6a
Burn
    lda $284
    bne Burn
    sta WSYNC
    sta $41
    lda #1
    sta $4a
    lda #$90
    sta $49
    ldx score
    lda Bar,x
    sta PF1
    lda #$1e
    sta $48
    sta WSYNC
    sta WSYNC
    lda #$2a
    sta $48
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    lda #$24
    sta $48
    sta WSYNC
    sta WSYNC
    lda #0
    sta PF1
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    lda #0
    sta $4a
    lda #$98
    sta $49
    lda #$1e
    sta $48
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    sta WSYNC
    ldy #42
    ldx cy
    lda angle
    lsr
    lda shape-1,y
    bcs Odd
    jmp Layer
Odd
    jmp OddLayer
; Two views per 3F bank. Separate absolute loads let both kernels
; finish the first PF1 write by cycle 24, ahead of the left edge.
Layer
    sta WSYNC
    sta $5b
    lda ink-1,y
    sta $46
    lda $1000,x
    sta PF0
    lda $102a,x
    sta PF1
    lda $1054,x
    sta PF2
    lda $107e,x
    sta PF0
    lda $10a8,x
    sta PF1
    lda $10d2,x
    sta PF2
    lda (wakePtr),y
    sta WSYNC
    sta $5c
    lda River,y
    sta $49
    lda $1100,x
    sta PF0
    lda $112a,x
    sta PF1
    lda $1154,x
    sta PF2
    lda $117e,x
    sta PF0
    lda $11a8,x
    sta PF1
    lda $11d2,x
    sta PF2
    sta WSYNC
    lda Meadow,y
    sta $48
    bit $80
    lda $1200,x
    sta PF0
    lda $122a,x
    sta PF1
    lda $1254,x
    sta PF2
    lda $127e,x
    sta PF0
    lda $12a8,x
    sta PF1
    lda $12d2,x
    sta PF2
    sta WSYNC
    lda bank
    cpy #26
    bne KeepEven
    sta $3f
KeepEven
    lda $1300,x
    sta PF0
    lda $132a,x
    sta PF1
    lda $1354,x
    sta PF2
    lda $137e,x
    sta PF0
    lda $13a8,x
    sta PF1
    lda $13d2,x
    sta PF2
    inx
    dey
    beq SkipOdd
    lda shape-1,y
    jmp Layer
SkipOdd
    jmp Tail
OddLayer
    sta WSYNC
    sta $5b
    lda ink-1,y
    sta $46
    lda $1400,x
    sta PF0
    lda $142a,x
    sta PF1
    lda $1454,x
    sta PF2
    lda $147e,x
    sta PF0
    lda $14a8,x
    sta PF1
    lda $14d2,x
    sta PF2
    lda (wakePtr),y
    sta WSYNC
    sta $5c
    lda River,y
    sta $49
    lda $1500,x
    sta PF0
    lda $152a,x
    sta PF1
    lda $1554,x
    sta PF2
    lda $157e,x
    sta PF0
    lda $15a8,x
    sta PF1
    lda $15d2,x
    sta PF2
    sta WSYNC
    lda Meadow,y
    sta $48
    bit $80
    lda $1600,x
    sta PF0
    lda $162a,x
    sta PF1
    lda $1654,x
    sta PF2
    lda $167e,x
    sta PF0
    lda $16a8,x
    sta PF1
    lda $16d2,x
    sta PF2
    sta WSYNC
    lda bank
    cpy #26
    bne KeepOdd
    sta $3f
KeepOdd
    lda $1700,x
    sta PF0
    lda $172a,x
    sta PF1
    lda $1754,x
    sta PF2
    lda $177e,x
    sta PF0
    lda $17a8,x
    sta PF1
    lda $17d2,x
    sta PF2
    inx
    dey
    beq Tail
    lda shape-1,y
    jmp OddLayer
Tail
    sta WSYNC
    lda #0
    sta $49
    sta PF0
    sta PF1
    sta PF2
    sta $5b
    sta $5c
    sta WSYNC
    lda #2
    sta $41
    lda #35
    sta $296
    lda #44
    sta $3f
    jsr Logic

    lda #12
    sta $55
    ldx sound
    beq Mute
    dec sound
    lda score
    cmp #7
    beq Fanfare
    nop
    lda note
    jmp Tone
Fanfare
    txa
    lsr
    lsr
    lsr
    tax
    lda Song,x
Tone
    sta $57
    lda #6
    bne Volume
Mute
    lda #0
Volume
    sta $59
Overscan
    lda $284
    bne Overscan
    sta WSYNC
    jmp Frame
Song
    .byte 23,17,14,11,14,17,19,25
Bar
    .byte 0,128,192,224,240,248,252,254
ResetState
    lda #0
    ldx #31
ResetLoop
    sta $80,x
    dex
    bpl ResetLoop
    lda #80
    sta tx
    lda #15
    sta oldy
    lda #29
    sta ty
    rts
    align 256
River
    ds 8,$a8
    ds 8,$98
    ds 7,$94
    ds 7,$92
    ds 2,$82
    ds 5,$9c
    ds 6,$98
Meadow
    ds 7,$0e
    ds 9,$ae
    ds 7,$9c
    ds 4,$98
    ds 4,$d4
    ds 3,$c6
    ds 2,$d8
    ds 7,$0e
    align 256
Ring
RINGDATA
    rend
    org $1fffc
    .word Start,Start

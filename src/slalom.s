; Reef Rush Sprint. 160-wide play surface. N,E,S,W,fire.
swX=$a0
swY=$a1
buttons=$a2
frame=$a3
swTime=$a4
face=$a5
deep=$a6
swell=$a7
ringX=$a8
ringY=$a9
swAge=$aa
swDir=$ab
gate=$ac
hits=$ad
result=$ae
power=$af
init:
 lda #80
 sta swX
 sta ringX
 lda #145
 sta swY
 lda #70
 sta ringY
 lda #0
 sta swTime
 sta face
 sta frame
 sta deep
 sta gate
 sta hits
 sta result
 sta power
 sta swAge
 sta swell
impact:
 rts
tick:
 inc swTime
 lda result
 beq driving
 lda buttons
 and #17
 bne retry
 lda #2
 sta result
 rts
retry:
 lda result
 cmp #2
 bne impact
 jmp init
driving:
 lda #3
 sta face
 lda buttons
 and #2
 beq :+
 lda #6
 sta face
 lda swX
 cmp #141
 bcs :+
 inc swX
 inc swX
: lda buttons
 and #8
 beq :+
 lda #0
 sta face
 lda swX
 cmp #19
 bcc :+
 dec swX
 dec swX
: lda swTime
 and #8
 ora face
 ora deep
 sta frame
 lda swTime
 lsr
 lsr
 and #15
 tax
 lda bob,x
 sta swY
 lda buttons
 and #17
 beq coast
 lda power
 cmp #5
 bcs roll
 inc power
 bne roll
coast:
 lda power
 beq stop
 cmp #3
 bcc roll
 dec power
roll:
 lda swAge
 clc
 adc power
 bcs cross
 sta swAge
 lsr
 sta swDir
 lsr
 clc
 adc #69
 sta ringY
 lda swAge
 lsr
 lsr
 lsr
 lsr
 cmp #14
 bcc :+
 lda #13
: sta swell
stop:
 rts
cross:
 lda swX
 sec
 sbc ringX
 clc
 adc #21
 cmp #43
 bcs miss
 inc hits
 lda #0
 sta deep
 beq gateNext
miss:
 lda #16
 sta deep
 lda #1
 sta power
gateNext:
 inc gate
 ldx gate
 cpx #12
 bcs finish
 lda course,x
 sta ringX
 lda #0
 sta swAge
 sta swell
 lda #69
 sta ringY
 rts
finish:
 lda #80
 sta ringX
 lda #95
 sta ringY
 inc result
 lda hits
 cmp #9
 lda #14
 bcs :+
 lda #15
: sta swell
 rts
course: .byte 80,49,106,78,123,72,39,84,117,67,103,53
bob: .byte 145,143,141,141,142,144,146,149,149,148,145,144,143,144,146,147
